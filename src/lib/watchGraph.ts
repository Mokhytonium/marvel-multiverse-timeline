import type { MediaRow, PrerequisiteRow } from '../data/types';
import { getMediaRuntime } from '../data/runtimes';

export type OrderMode = 'chronological' | 'release';

export interface RankTier {
  id: string;
  label: string;
  subtitle: string;
  minPct: number;
  accent: string;
}

export const RANK_TIERS: RankTier[] = [
  { id: 'god_of_stories', label: 'God of Stories', subtitle: 'Every single branch mastered.', minPct: 100, accent: '#059669' },
  { id: 'nexus_being', label: 'Nexus Being', subtitle: 'You hold the multiverse together.', minPct: 75, accent: '#2563EB' },
  { id: 'sorcerer_supreme', label: 'Sorcerer Supreme', subtitle: 'Deep knowledge across realities.', minPct: 50, accent: '#7C3AED' },
  { id: 'avenger', label: 'Avenger', subtitle: 'A solid hero of the main timeline.', minPct: 25, accent: '#D97706' },
  { id: 'recruit', label: 'S.H.I.E.L.D. Recruit', subtitle: 'Just getting started on the Sacred Timeline.', minPct: 1, accent: '#0EA5E9' },
  { id: 'variant', label: 'Variant', subtitle: 'Begin your journey from any origin.', minPct: 0, accent: '#71717A' },
];

export function getRankTier(pct: number): RankTier {
  for (const tier of RANK_TIERS) {
    if (pct >= tier.minPct) return tier;
  }
  return RANK_TIERS[RANK_TIERS.length - 1];
}

/**
 * Reverse BFS: collect all transitive prerequisites of `targetId` (excluding `targetId` itself).
 */
export function getPrereqClosure(
  targetId: string,
  prereqsByMedia: Map<string, PrerequisiteRow>,
): Set<string> {
  const visited = new Set<string>();
  const queue: string[] = [...(prereqsByMedia.get(targetId)?.direct_prereq_ids ?? [])];
  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visited.has(id) || id === targetId) continue;
    visited.add(id);
    for (const parentId of prereqsByMedia.get(id)?.direct_prereq_ids ?? []) {
      if (!visited.has(parentId) && parentId !== targetId) {
        queue.push(parentId);
      }
    }
  }
  return visited;
}

/**
 * Kahn's Topological Sort with priority tie-breaking (chronological or release order).
 * Guarantees every prerequisite appears before any title that depends on it.
 */
export function topologicalWatchOrder(
  ids: Iterable<string>,
  mode: OrderMode,
  mediaById: Map<string, MediaRow>,
  prereqsByMedia: Map<string, PrerequisiteRow>,
): string[] {
  const subset = new Set(ids);
  const inDegree = new Map<string, number>();
  const children = new Map<string, string[]>();

  for (const id of subset) {
    inDegree.set(id, 0);
    children.set(id, []);
  }

  for (const id of subset) {
    const prereqs = prereqsByMedia.get(id)?.direct_prereq_ids ?? [];
    for (const pid of prereqs) {
      if (!subset.has(pid)) continue;
      inDegree.set(id, (inDegree.get(id) ?? 0) + 1);
      children.get(pid)!.push(id);
    }
  }

  const compare = (a: string, b: string) => {
    const ma = mediaById.get(a);
    const mb = mediaById.get(b);
    if (!ma || !mb) return a.localeCompare(b);
    if (mode === 'release') {
      return ma.release_year - mb.release_year || ma.chronological_order - mb.chronological_order;
    }
    return ma.chronological_order - mb.chronological_order;
  };

  const ready: string[] = [];
  for (const [id, deg] of inDegree) {
    if (deg === 0) ready.push(id);
  }
  ready.sort(compare);

  const result: string[] = [];
  while (ready.length > 0) {
    const current = ready.shift()!;
    result.push(current);
    for (const childId of children.get(current) ?? []) {
      const nextDeg = (inDegree.get(childId) ?? 1) - 1;
      inDegree.set(childId, nextDeg);
      if (nextDeg === 0) {
        ready.push(childId);
        ready.sort(compare);
      }
    }
  }

  // Fallback safeguard if a cycle ever appeared in untrusted data
  if (result.length < subset.size) {
    const remaining = [...subset].filter((id) => !result.includes(id)).sort(compare);
    result.push(...remaining);
  }

  return result;
}

/**
 * Smart Watch-Order Planner:
 * Returns the minimal topologically ordered chain needed to watch `targetId`,
 * subtracting anything already in `watchedIds`.
 */
export function buildWatchPlan(
  targetId: string,
  watchedIds: Set<string>,
  mode: OrderMode,
  mediaById: Map<string, MediaRow>,
  prereqsByMedia: Map<string, PrerequisiteRow>,
): {
  allPrereqIds: string[];
  remainingIds: string[];
  watchedPrereqCount: number;
  remainingMinutes: number;
  totalMinutes: number;
  isTargetWatched: boolean;
} {
  const closure = getPrereqClosure(targetId, prereqsByMedia);
  const allPrereqIds = topologicalWatchOrder(closure, mode, mediaById, prereqsByMedia);
  const remainingIds = allPrereqIds.filter((id) => !watchedIds.has(id));
  const totalMinutes = allPrereqIds.reduce((sum, id) => sum + getMediaRuntime(id), 0);
  const remainingMinutes = remainingIds.reduce((sum, id) => sum + getMediaRuntime(id), 0);
  return {
    allPrereqIds,
    remainingIds,
    watchedPrereqCount: allPrereqIds.length - remainingIds.length,
    remainingMinutes,
    totalMinutes,
    isTargetWatched: watchedIds.has(targetId),
  };
}

/**
 * Next Ready Frontier (in-degree 0 unwatched nodes given current watched set).
 */
export function getNextReadyTitles(
  watchedIds: Set<string>,
  mediaRows: MediaRow[],
  prereqsByMedia: Map<string, PrerequisiteRow>,
  mode: OrderMode = 'chronological',
): MediaRow[] {
  const ready = mediaRows.filter((m) => {
    if (watchedIds.has(m.id)) return false;
    const prereqs = prereqsByMedia.get(m.id)?.direct_prereq_ids ?? [];
    return prereqs.every((pid) => watchedIds.has(pid));
  });
  return ready.sort((a, b) =>
    mode === 'release'
      ? a.release_year - b.release_year || a.chronological_order - b.chronological_order
      : a.chronological_order - b.chronological_order,
  );
}

/**
 * Critical Path DP in a DAG: assigns each node its longest prerequisite chain depth.
 */
export function computeDagDepths(
  mediaRows: MediaRow[],
  prereqsByMedia: Map<string, PrerequisiteRow>,
): Map<string, number> {
  const memo = new Map<string, number>();
  const visiting = new Set<string>();

  const dfs = (id: string): number => {
    if (memo.has(id)) return memo.get(id)!;
    if (visiting.has(id)) return 0; // cycle guard
    visiting.add(id);
    const prereqs = prereqsByMedia.get(id)?.direct_prereq_ids ?? [];
    let best = 0;
    for (const pid of prereqs) {
      best = Math.max(best, 1 + dfs(pid));
    }
    visiting.delete(id);
    memo.set(id, best);
    return best;
  };

  for (const m of mediaRows) dfs(m.id);
  return memo;
}

/**
 * Transitive Reduction of the prerequisite DAG:
 * Keeps only essential direct edges (removes u -> v if v is already reachable from u via another path).
 */
export function computeTransitiveReduction(
  prereqsByMedia: Map<string, PrerequisiteRow>,
): Map<string, { essential: string[]; redundant: string[] }> {
  const result = new Map<string, { essential: string[]; redundant: string[] }>();

  for (const [id, row] of prereqsByMedia) {
    const direct = row.direct_prereq_ids;
    if (direct.length <= 1) {
      result.set(id, { essential: [...direct], redundant: [] });
      continue;
    }

    // Collect indirect ancestors reachable from each direct prerequisite
    const indirectSets = new Map<string, Set<string>>();
    for (const pid of direct) {
      indirectSets.set(pid, getPrereqClosure(pid, prereqsByMedia));
    }

    const essential: string[] = [];
    const redundant: string[] = [];
    for (const candidate of direct) {
      const coveredByOther = direct.some(
        (other) => other !== candidate && indirectSets.get(other)?.has(candidate),
      );
      if (coveredByOther) redundant.push(candidate);
      else essential.push(candidate);
    }

    result.set(id, { essential, redundant });
  }

  return result;
}

export interface GroupProgress {
  key: string;
  label: string;
  watched: number;
  total: number;
  pct: number;
  watchedMinutes: number;
  totalMinutes: number;
  ids: string[];
}

export interface ProgressStats {
  watchedCount: number;
  totalCount: number;
  pct: number;
  watchedMinutes: number;
  totalMinutes: number;
  remainingMinutes: number;
  earthsCompleted: number;
  earthsTotal: number;
  rank: RankTier;
  bySaga: GroupProgress[];
  byPhase: GroupProgress[];
  byEarth: GroupProgress[];
  byType: GroupProgress[];
}

function buildGroupStats(
  items: MediaRow[],
  watchedSet: Set<string>,
  keyFn: (m: MediaRow) => string,
  labelFn: (key: string) => string,
  order?: string[],
): GroupProgress[] {
  const buckets = new Map<string, MediaRow[]>();
  for (const m of items) {
    const k = keyFn(m);
    const list = buckets.get(k) ?? [];
    list.push(m);
    buckets.set(k, list);
  }
  const keys = order
    ? [...order.filter((k) => buckets.has(k)), ...[...buckets.keys()].filter((k) => !order.includes(k))]
    : [...buckets.keys()].sort((a, b) => (buckets.get(b)?.length ?? 0) - (buckets.get(a)?.length ?? 0));

  return keys.map((key) => {
    const list = buckets.get(key)!;
    const ids = list.map((m) => m.id);
    const watched = list.filter((m) => watchedSet.has(m.id)).length;
    const totalMinutes = list.reduce((s, m) => s + getMediaRuntime(m), 0);
    const watchedMinutes = list
      .filter((m) => watchedSet.has(m.id))
      .reduce((s, m) => s + getMediaRuntime(m), 0);
    return {
      key,
      label: labelFn(key),
      watched,
      total: list.length,
      pct: list.length > 0 ? Math.round((watched / list.length) * 100) : 0,
      watchedMinutes,
      totalMinutes,
      ids,
    };
  });
}

export function computeProgressStats(
  watchedSet: Set<string>,
  mediaRows: MediaRow[],
  labels: {
    saga: Record<string, string>;
    type: Record<string, string>;
    earth: (id: string) => string;
  },
): ProgressStats {
  const totalCount = mediaRows.length;
  const watchedCount = mediaRows.filter((m) => watchedSet.has(m.id)).length;
  const pct = totalCount > 0 ? Math.round((watchedCount / totalCount) * 100) : 0;
  const totalMinutes = mediaRows.reduce((s, m) => s + getMediaRuntime(m), 0);
  const watchedMinutes = mediaRows
    .filter((m) => watchedSet.has(m.id))
    .reduce((s, m) => s + getMediaRuntime(m), 0);

  const bySaga = buildGroupStats(
    mediaRows,
    watchedSet,
    (m) => m.saga,
    (k) => labels.saga[k] ?? k,
    ['infinity', 'multiverse', 'legacy_fox', 'legacy_sony', 'none'],
  );
  const byPhase = buildGroupStats(
    mediaRows,
    watchedSet,
    (m) => m.phase ?? 'unphased',
    (k) => (k === 'unphased' ? 'Unphased / Legacy' : `Phase ${k}`),
    ['1', '2', '3', '4', '5', '6', 'unphased'],
  );
  const byEarth = buildGroupStats(
    mediaRows,
    watchedSet,
    (m) => m.primary_earth,
    (k) => labels.earth(k),
  );
  const byType = buildGroupStats(
    mediaRows,
    watchedSet,
    (m) => m.type,
    (k) => labels.type[k] ?? k,
    ['movie', 'series', 'special', 'short'],
  );

  const earthsCompleted = byEarth.filter((g) => g.total > 0 && g.watched === g.total).length;

  return {
    watchedCount,
    totalCount,
    pct,
    watchedMinutes,
    totalMinutes,
    remainingMinutes: Math.max(0, totalMinutes - watchedMinutes),
    earthsCompleted,
    earthsTotal: byEarth.length,
    rank: getRankTier(pct),
    bySaga,
    byPhase,
    byEarth,
    byType,
  };
}

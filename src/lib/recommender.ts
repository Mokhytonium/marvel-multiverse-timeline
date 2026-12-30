import type { MediaRow, PrerequisiteRow } from '../data/types';
import type { OrderMode } from './watchGraph';

export interface UserTasteSignals {
  watchedIds: Set<string>;
  queueIds: Set<string>;
  favoriteIds: Set<string>;
  ratings: Record<string, number>;
  watchedDates: Record<string, string>;
  spoilerCutoffId?: string | null;
  orderMode: OrderMode;
}

export interface RecommendationItem {
  media: MediaRow;
  score: number; // 0..100
  reason: string;
  bucket: 'queue' | 'unlocks_queue' | 'continuation' | 'taste' | 'starter';
}

const COLD_START_IDS = [
  'mcu-003',        // Iron Man
  'mcu-001',        // Captain America: The First Avenger
  'fox-xmen-001',   // X-Men: First Class
  'sony-tobey-001', // Spider-Man (2002)
  'netflix-dd-001', // Daredevil (Season 1)
];

function buildCharacterIdf(
  mediaRows: MediaRow[],
  charactersByMedia: Map<string, string[]>,
): Map<string, number> {
  const df = new Map<string, number>();
  const total = Math.max(1, mediaRows.length);
  for (const m of mediaRows) {
    const unique = new Set(charactersByMedia.get(m.id) ?? []);
    for (const c of unique) {
      df.set(c, (df.get(c) ?? 0) + 1);
    }
  }
  const idf = new Map<string, number>();
  for (const [c, count] of df) {
    idf.set(c, Math.log((total + 1) / (count + 1)) + 1);
  }
  return idf;
}

function getSignalWeight(id: string, signals: UserTasteSignals): number {
  let w = 0;
  if (signals.favoriteIds.has(id)) w += 3.0;
  const r = signals.ratings[id] ?? 0;
  if (r >= 4) w += 2.5;
  else if (r >= 3) w += 0.5;
  else if (r > 0 && r <= 2) w -= 2.0;

  if (signals.queueIds.has(id)) w += 2.0;
  if (signals.watchedIds.has(id)) {
    w += 1.0;
    const date = signals.watchedDates[id];
    if (date) {
      const daysAgo = (Date.now() - Date.parse(date)) / 86_400_000;
      if (Number.isFinite(daysAgo) && daysAgo >= 0 && daysAgo < 30) {
        w += 0.5 * (1 - daysAgo / 30);
      }
    }
  }
  return w;
}

function buildPrereqChildren(
  prereqsByMedia: Map<string, PrerequisiteRow>,
): Map<string, string[]> {
  const children = new Map<string, string[]>();
  for (const [id, row] of prereqsByMedia) {
    for (const pid of row.direct_prereq_ids) {
      const list = children.get(pid) ?? [];
      list.push(id);
      children.set(pid, list);
    }
  }
  return children;
}

function isAfterSpoilerCutoff(
  m: MediaRow,
  cutoff: MediaRow | undefined,
  orderMode: OrderMode,
): boolean {
  if (!cutoff) return false;
  if (orderMode === 'release') {
    return (
      m.release_year > cutoff.release_year ||
      (m.release_year === cutoff.release_year && m.chronological_order > cutoff.chronological_order)
    );
  }
  return m.chronological_order > cutoff.chronological_order;
}

/**
 * Hybrid Client-Side Recommendation Engine
 * Combines:
 *  - Prerequisite Readiness (25%)
 *  - Queue Intent & Unlocking Queued Titles (25%)
 *  - Character TF-IDF / Cosine Similarity (20%)
 *  - Metadata Attribute Affinity: Saga, Earth, Studio, Type, Travel (15%)
 *  - Direct Sequel / Series Continuation (10%)
 *  - Chronological / Release Order Tie-breaker (5%)
 * Followed by lightweight MMR diversity re-ranking.
 */
export function computeRecommendations(
  mediaRows: MediaRow[],
  mediaById: Map<string, MediaRow>,
  prereqsByMedia: Map<string, PrerequisiteRow>,
  charactersByMedia: Map<string, string[]>,
  signals: UserTasteSignals,
  limit = 12,
): RecommendationItem[] {
  const hasAnySignal =
    signals.watchedIds.size > 0 ||
    signals.queueIds.size > 0 ||
    signals.favoriteIds.size > 0 ||
    Object.keys(signals.ratings).length > 0;

  const cutoff = signals.spoilerCutoffId ? mediaById.get(signals.spoilerCutoffId) : undefined;

  // Cold Start: curate strong entry points across distinct franchises
  if (!hasAnySignal) {
    return COLD_START_IDS.map((id) => mediaById.get(id))
      .filter((m): m is MediaRow => Boolean(m) && !isAfterSpoilerCutoff(m!, cutoff, signals.orderMode))
      .map((media, idx) => ({
        media,
        score: 95 - idx * 4,
        reason:
          media.id === 'mcu-003'
            ? 'Best starting point · Infinity Saga'
            : media.id === 'mcu-001'
              ? 'First chronologically (1943)'
              : media.id === 'fox-xmen-001'
                ? 'Start the X-Men timeline'
                : media.id === 'sony-tobey-001'
                  ? 'Classic Spider-Man trilogy'
                  : 'Top-rated grounded series',
        bucket: 'starter' as const,
      }));
  }

  const idf = buildCharacterIdf(mediaRows, charactersByMedia);
  const childrenMap = buildPrereqChildren(prereqsByMedia);

  // Build weighted user taste profile
  const charProfile = new Map<string, number>();
  const sagaWeight = new Map<string, number>();
  const earthWeight = new Map<string, number>();
  const studioWeight = new Map<string, number>();
  const typeWeight = new Map<string, number>();
  let totalPosWeight = 0;

  for (const m of mediaRows) {
    const w = getSignalWeight(m.id, signals);
    if (w === 0) continue;
    if (w > 0) totalPosWeight += w;

    sagaWeight.set(m.saga, (sagaWeight.get(m.saga) ?? 0) + w);
    earthWeight.set(m.primary_earth, (earthWeight.get(m.primary_earth) ?? 0) + w);
    studioWeight.set(m.studio, (studioWeight.get(m.studio) ?? 0) + w);
    typeWeight.set(m.type, (typeWeight.get(m.type) ?? 0) + w);

    for (const c of new Set(charactersByMedia.get(m.id) ?? [])) {
      const val = (idf.get(c) ?? 1) * w;
      charProfile.set(c, (charProfile.get(c) ?? 0) + val);
    }
  }

  // Compute direct & 1-hop prerequisites needed for queued items
  const unlocksQueueTarget = new Map<string, MediaRow>();
  for (const qId of signals.queueIds) {
    if (signals.watchedIds.has(qId)) continue;
    const qMedia = mediaById.get(qId);
    if (!qMedia) continue;
    const direct = prereqsByMedia.get(qId)?.direct_prereq_ids ?? [];
    for (const pid of direct) {
      if (!signals.watchedIds.has(pid) && !unlocksQueueTarget.has(pid)) {
        unlocksQueueTarget.set(pid, qMedia);
      }
    }
  }

  const maxOrder = Math.max(1, mediaRows.length);
  const scored: RecommendationItem[] = [];

  for (const m of mediaRows) {
    if (signals.watchedIds.has(m.id)) continue;
    if (isAfterSpoilerCutoff(m, cutoff, signals.orderMode)) continue;

    // 1. Prerequisite readiness (0..1)
    const prereqs = prereqsByMedia.get(m.id)?.direct_prereq_ids ?? [];
    const watchedPrereqs = prereqs.filter((pid) => signals.watchedIds.has(pid));
    const prereqReady = prereqs.length === 0 ? 1 : watchedPrereqs.length / prereqs.length;

    // 2. Queue intent (0..1)
    const inQueue = signals.queueIds.has(m.id);
    const unlockedTarget = unlocksQueueTarget.get(m.id);
    const queueScore = inQueue ? (prereqReady === 1 ? 1.0 : 0.6) : unlockedTarget ? 0.92 : 0;

    // 3. Character TF-IDF similarity (0..1)
    const chars = new Set(charactersByMedia.get(m.id) ?? []);
    let charDot = 0;
    let bestChar = '';
    let bestCharContribution = 0;
    for (const c of chars) {
      const pw = charProfile.get(c) ?? 0;
      if (pw <= 0) continue;
      const contrib = pw * (idf.get(c) ?? 1);
      charDot += contrib;
      if (contrib > bestCharContribution) {
        bestCharContribution = contrib;
        bestChar = c;
      }
    }
    const charSim = totalPosWeight > 0 ? Math.min(1, charDot / (totalPosWeight * 18)) : 0;

    // 4. Attribute affinity (0..1)
    const norm = Math.max(1, totalPosWeight);
    const attrRaw =
      Math.max(0, (sagaWeight.get(m.saga) ?? 0) / norm) * 0.35 +
      Math.max(0, (earthWeight.get(m.primary_earth) ?? 0) / norm) * 0.3 +
      Math.max(0, (studioWeight.get(m.studio) ?? 0) / norm) * 0.15 +
      Math.max(0, (typeWeight.get(m.type) ?? 0) / norm) * 0.2;
    const attrSim = Math.min(1, attrRaw);

    // 5. Continuation score (direct sequel to something watched/liked)
    let bestParent: MediaRow | null = null;
    let bestParentWeight = 0;
    for (const pid of prereqs) {
      if (!signals.watchedIds.has(pid)) continue;
      const pw = getSignalWeight(pid, signals);
      if (pw > bestParentWeight) {
        bestParentWeight = pw;
        bestParent = mediaById.get(pid) ?? null;
      }
    }
    const chainScore = bestParent ? Math.min(1, bestParentWeight / 3.5) : 0;

    // 6. Order tie-breaker (earlier ready items slightly favored)
    const orderRank =
      signals.orderMode === 'release'
        ? 1 - (Math.max(0, m.release_year - 2000) / 35)
        : 1 - m.chronological_order / maxOrder;
    const orderScore = Math.max(0, Math.min(1, orderRank));

    // Also slight penalty if this item has unwatched prerequisites and isn't unlocking a queue item
    const total =
      (0.25 * prereqReady +
        0.25 * queueScore +
        0.20 * charSim +
        0.15 * attrSim +
        0.10 * chainScore +
        0.05 * orderScore) *
      100;

    // Also check if this item unlocks children
    const childCount = (childrenMap.get(m.id) ?? []).length;
    const finalScore = Math.min(100, Math.round(total + Math.min(4, childCount * 0.8)));

    // Pick crisp explainable reason
    let reason = 'Matches your watchlist';
    let bucket: RecommendationItem['bucket'] = 'taste';

    if (inQueue && prereqReady === 1) {
      reason = 'Ready in your Queue';
      bucket = 'queue';
    } else if (unlockedTarget) {
      reason = `Unlocks ${shortName(unlockedTarget.title)}`;
      bucket = 'unlocks_queue';
    } else if (bestParent && prereqReady === 1 && chainScore >= 0.4) {
      reason = `Follows ${shortName(bestParent.title)}`;
      bucket = 'continuation';
    } else if (bestChar && charSim >= 0.25) {
      reason = `Features ${bestChar}`;
      bucket = 'taste';
    } else if (prereqReady === 1 && prereqs.length > 0) {
      reason = 'Prerequisites satisfied';
      bucket = 'continuation';
    } else if (prereqs.length > 0) {
      reason = `${watchedPrereqs.length}/${prereqs.length} prerequisites done`;
      bucket = 'taste';
    } else {
      reason = `${m.release_year} · Independent start`;
      bucket = 'starter';
    }

    scored.push({ media: m, score: finalScore, reason, bucket });
  }

  scored.sort((a, b) => b.score - a.score || a.media.chronological_order - b.media.chronological_order);

  // Lightweight MMR diversity re-ranking (avoid stacking the exact same Earth/franchise in top row)
  const picked: RecommendationItem[] = [];
  const earthCounts = new Map<string, number>();
  const prefixCounts = new Map<string, number>();
  const remaining = [...scored];

  while (picked.length < limit && remaining.length > 0) {
    let bestIdx = 0;
    let bestAdj = -Infinity;
    for (let i = 0; i < Math.min(remaining.length, 30); i++) {
      const item = remaining[i];
      const prefix = item.media.title.split(':')[0].split('(')[0].trim().toLowerCase();
      const pPen = (prefixCounts.get(prefix) ?? 0) * 14;
      const ePen = (earthCounts.get(item.media.primary_earth) ?? 0) * 4;
      const adj = item.score - pPen - ePen;
      if (adj > bestAdj) {
        bestAdj = adj;
        bestIdx = i;
      }
    }
    const chosen = remaining.splice(bestIdx, 1)[0];
    picked.push(chosen);
    const prefix = chosen.media.title.split(':')[0].split('(')[0].trim().toLowerCase();
    prefixCounts.set(prefix, (prefixCounts.get(prefix) ?? 0) + 1);
    earthCounts.set(chosen.media.primary_earth, (earthCounts.get(chosen.media.primary_earth) ?? 0) + 1);
  }

  return picked;
}

function shortName(title: string): string {
  return title
    .replace(/\s*\(Season\s*(\d+)\)/i, ' S$1')
    .replace(/^Avengers:\s*/i, '')
    .replace(/^Spider-Man:\s*/i, '')
    .replace(/^Doctor Strange in the\s*/i, '')
    .trim();
}

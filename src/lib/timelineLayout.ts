import type { MediaRow, TravelEventRow } from '../data/types';
import { eventsByMedia, mediaById, prereqsByMedia } from '../data/loadData';
import { CORE_EARTH_RAILS, MINOR_EARTH_ORDER, formatEarth } from './format';

/* ── Geometry constants (pure 2D HTML/CSS + SVG, horizontal-only fit) ── */
export const SIDEBAR_WIDTH = 188;
export const RULER_HEIGHT = 40;
export const ZONE_GAP = 5;

export const ERA_JUMPS: { id: string; label: string; year: number }[] = [
  { id: '1940s', label: '1940s', year: 1940 },
  { id: '2008', label: '2008', year: 2008 },
  { id: '2012', label: '2012', year: 2012 },
  { id: '2018', label: '2018', year: 2018 },
  { id: '2021', label: '2021', year: 2021 },
  { id: '2024', label: '2024', year: 2024 },
  { id: '2026', label: '2026', year: 2026 },
];

export type CardMode = 'vertical' | 'compact' | 'dot';

export interface LaneLayout {
  id: string;
  label: string;
  kind: 'tva' | 'void' | 'earth';
  isCore: boolean;
  isPrimaryTrunk: boolean;
  yTop: number;
  height: number;
  yCenter: number;
  itemCount: number;
}

export interface NodePosition {
  mediaId: string;
  laneId: string;
  x: number;
  y: number;
  isGhost?: boolean;
}

export interface RulerTick {
  key: string;
  label: string;
  x: number;
  isMajor: boolean;
}

export interface SagaBand {
  key: string;
  label: string;
  kind: 'infinity' | 'multiverse';
  xStart: number;
  xEnd: number;
}

export interface ArcLayout {
  event: TravelEventRow;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  pathD: string;
  kind: 'multiverse' | 'time' | 'both' | 'post_credits' | 'prerequisite';
  /** 'card' = connects two real cards; 'rail' = drops to a hollow dot on target rail; 'stub' = off-map/hidden realm (shown on focus only) */
  routeType: 'card' | 'rail' | 'stub';
  isCrossLane: boolean;
  originLane: string;
  destLane: string;
  targetLabel?: string;
}

export interface TimelineLayout {
  canvasWidth: number;
  totalHeight: number;
  viewportHeight: number;
  isOverview: boolean;
  cardMode: CardMode;
  cardWidth: number;
  cardHeight: number;
  posterHeight: number;
  voidCardWidth: number;
  voidCardHeight: number;
  voidPosterHeight: number;
  slotStep: number;
  lanes: LaneLayout[];
  laneById: Map<string, LaneLayout>;
  primaryNodes: NodePosition[];
  primaryNodeById: Map<string, NodePosition>;
  tvaNodes: NodePosition[];
  voidNodes: NodePosition[];
  rulerTicks: RulerTick[];
  sagaBands: SagaBand[];
  eraPositions: Map<string, number>;
  arcs: ArcLayout[];
  localLoopMediaIds: Set<string>;
  hiddenMinorCount: number;
  minorEarthIds: string[];
}

export function getAllMinorEarthIds(mediaRows: MediaRow[]): string[] {
  const coreSet = new Set<string>(CORE_EARTH_RAILS);
  const found = new Set<string>();
  for (const m of mediaRows) {
    if (m.primary_earth !== 'tva' && m.primary_earth !== 'void' && !coreSet.has(m.primary_earth)) {
      found.add(m.primary_earth);
    }
  }
  const ordered: string[] = [];
  for (const id of MINOR_EARTH_ORDER) {
    if (found.has(id)) {
      ordered.push(id);
      found.delete(id);
    }
  }
  for (const id of [...found].sort()) ordered.push(id);
  return ordered;
}

export function getVisibleEarthIds(
  mediaRows: MediaRow[],
  showMinorEarths: boolean,
  forcedVisibleEarths?: Set<string>,
): string[] {
  const minorIds = getAllMinorEarthIds(mediaRows);
  const list: string[] = [...CORE_EARTH_RAILS];
  for (const id of minorIds) {
    if (showMinorEarths || forcedVisibleEarths?.has(id)) {
      list.push(id);
    }
  }
  return list;
}

/**
 * Pure 2D horizontal-only layout engine with accurate, bug-free arc routing.
 * - Zero fake self-loops ("movie out of itself back into itself")
 * - Zero snapping to unrelated movies on wrong Earths or distant years
 * - Clean hollow rail terminal dots when jumping to a visible Earth rail with no movie in that year
 * - Off-map realms (Earth-838, Dark Dimension, Quantum Realm, etc.) render as clean stubs ONLY on hover/focus
 */
export function computeTimelineLayout(
  allMedia: MediaRow[],
  allEvents: TravelEventRow[],
  showMinorEarths: boolean,
  viewportHeight: number,
  forcedVisibleEarths?: Set<string>,
  overviewStageWidth?: number | null,
  orderMode: 'chronological' | 'release' = 'chronological',
): TimelineLayout {
  const sorted = [...allMedia].sort((a, b) =>
    orderMode === 'release'
      ? a.release_year - b.release_year || a.chronological_order - b.chronological_order
      : a.chronological_order - b.chronological_order,
  );
  const minorEarthIds = getAllMinorEarthIds(sorted);
  const visibleEarthIds = getVisibleEarthIds(sorted, showMinorEarths, forcedVisibleEarths);
  const visibleEarthSet = new Set(visibleEarthIds);

  const safeH = Math.max(420, Math.round(viewportHeight || 760));
  const totalLaneCount = 2 + visibleEarthIds.length;

  const topPad = 4;
  const bottomPad = 4;
  const fixedGaps = ZONE_GAP * 2 + topPad + bottomPad;
  const availForLanes = Math.max(totalLaneCount * 28, safeH - RULER_HEIGHT - fixedGaps);

  const weights = [
    0.94, // TVA
    0.86, // The Void
    ...visibleEarthIds.map((id) => (id === 'earth-616' ? 1.14 : 1.0)),
  ];
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const laneHeights = weights.map((w) => Math.floor((availForLanes * w) / totalWeight));
  const sumHeights = laneHeights.reduce((a, b) => a + b, 0);
  const diff = availForLanes - sumHeights;
  if (laneHeights.length > 2) laneHeights[2] += diff;

  const isOverview = Boolean(overviewStageWidth && overviewStageWidth > 200);
  const minEarthLaneH = Math.min(...laneHeights.slice(2));
  const cardMode: CardMode = isOverview ? 'dot' : minEarthLaneH >= 96 ? 'vertical' : 'compact';

  let cardWidth: number;
  let cardHeight: number;
  let posterHeight: number;
  let voidCardWidth: number;
  let voidCardHeight: number;
  let voidPosterHeight: number;
  let slotStep: number;
  let canvasPadLeft: number;
  let canvasPadRight: number;

  if (isOverview && overviewStageWidth) {
    // Compress ALL 123 items cleanly to fit inside ONE viewport with ZERO horizontal scroll!
    canvasPadLeft = 20;
    canvasPadRight = 20;
    const usableW = Math.max(300, overviewStageWidth - canvasPadLeft - canvasPadRight);
    slotStep = usableW / Math.max(1, sorted.length - 1);
    const dotSize = Math.max(7, Math.min(10, Math.floor(slotStep * 0.85)));
    cardWidth = dotSize;
    cardHeight = dotSize;
    posterHeight = dotSize;
    voidCardWidth = dotSize;
    voidCardHeight = dotSize;
    voidPosterHeight = dotSize;
  } else if (cardMode === 'vertical') {
    const captionH = 26;
    const maxPosterH = Math.min(118, Math.max(60, minEarthLaneH - captionH - 14));
    posterHeight = Math.round(maxPosterH);
    cardWidth = Math.round((posterHeight * 2) / 3);
    cardHeight = posterHeight + captionH;

    const voidMaxH = Math.min(posterHeight - 8, Math.max(48, laneHeights[1] - 30));
    voidPosterHeight = Math.round(voidMaxH);
    voidCardWidth = Math.round((voidPosterHeight * 2) / 3);
    voidCardHeight = voidPosterHeight + 20;

    slotStep = Math.max(76, cardWidth + 24);
    canvasPadLeft = Math.round(cardWidth / 2) + 28;
    canvasPadRight = Math.round(cardWidth / 2) + 64;
  } else {
    const targetH = Math.min(54, Math.max(26, Math.floor(minEarthLaneH - 8)));
    cardHeight = targetH;
    posterHeight = Math.max(22, targetH - 4);
    cardWidth = targetH < 36 ? 112 : 124;

    const voidTargetH = Math.min(targetH, Math.max(26, Math.floor(laneHeights[1] - 8)));
    voidCardHeight = voidTargetH;
    voidPosterHeight = Math.max(22, voidTargetH - 4);
    voidCardWidth = cardWidth;

    slotStep = cardWidth + 16;
    canvasPadLeft = Math.round(cardWidth / 2) + 28;
    canvasPadRight = Math.round(cardWidth / 2) + 64;
  }

  const xByMediaId = new Map<string, number>();
  sorted.forEach((m, idx) => {
    xByMediaId.set(m.id, canvasPadLeft + idx * slotStep);
  });

  const canvasWidth = isOverview && overviewStageWidth
    ? overviewStageWidth
    : canvasPadLeft + (sorted.length - 1) * slotStep + canvasPadRight;

  const countByEarth = new Map<string, number>();
  for (const m of sorted) {
    countByEarth.set(m.primary_earth, (countByEarth.get(m.primary_earth) ?? 0) + 1);
  }

  const voidMediaIds = new Set<string>();
  for (const m of sorted) {
    if (m.earths_visited.includes('void')) voidMediaIds.add(m.id);
  }
  for (const e of allEvents) {
    if (e.origin_earth === 'void' || e.destination_earth === 'void') {
      voidMediaIds.add(e.media_id);
    }
  }
  const tvaPrimaryItems = sorted.filter((m) => m.primary_earth === 'tva');
  const voidItems = sorted.filter((m) => voidMediaIds.has(m.id));

  const lanes: LaneLayout[] = [];
  let cursorY = RULER_HEIGHT + topPad;

  lanes.push({
    id: 'tva',
    label: 'TVA',
    kind: 'tva',
    isCore: true,
    isPrimaryTrunk: false,
    yTop: cursorY,
    height: laneHeights[0],
    yCenter: cursorY + laneHeights[0] / 2,
    itemCount: tvaPrimaryItems.length,
  });
  cursorY += laneHeights[0] + ZONE_GAP;

  lanes.push({
    id: 'void',
    label: 'The Void',
    kind: 'void',
    isCore: true,
    isPrimaryTrunk: false,
    yTop: cursorY,
    height: laneHeights[1],
    yCenter: cursorY + laneHeights[1] / 2,
    itemCount: voidItems.length,
  });
  cursorY += laneHeights[1] + ZONE_GAP;

  visibleEarthIds.forEach((earthId, idx) => {
    const isCore = (CORE_EARTH_RAILS as readonly string[]).includes(earthId);
    const isPrimaryTrunk = earthId === 'earth-616';
    const h = laneHeights[2 + idx];
    lanes.push({
      id: earthId,
      label: formatEarth(earthId),
      kind: 'earth',
      isCore,
      isPrimaryTrunk,
      yTop: cursorY,
      height: h,
      yCenter: cursorY + h / 2,
      itemCount: countByEarth.get(earthId) ?? 0,
    });
    cursorY += h;
  });

  const totalHeight = safeH;
  const laneById = new Map(lanes.map((l) => [l.id, l]));

  const primaryNodes: NodePosition[] = [];
  const primaryNodeById = new Map<string, NodePosition>();
  const tvaNodes: NodePosition[] = [];
  const voidNodes: NodePosition[] = [];
  const voidNodeById = new Map<string, NodePosition>();

  const tvaLane = laneById.get('tva')!;
  const voidLane = laneById.get('void')!;

  for (const m of sorted) {
    const x = xByMediaId.get(m.id)!;

    if (m.primary_earth === 'tva') {
      const node: NodePosition = {
        mediaId: m.id,
        laneId: 'tva',
        x,
        y: tvaLane.yCenter,
      };
      tvaNodes.push(node);
      primaryNodes.push(node);
      primaryNodeById.set(m.id, node);
    } else if (visibleEarthSet.has(m.primary_earth)) {
      const lane = laneById.get(m.primary_earth)!;
      const node: NodePosition = {
        mediaId: m.id,
        laneId: m.primary_earth,
        x,
        y: lane.yCenter,
      };
      primaryNodes.push(node);
      primaryNodeById.set(m.id, node);
    }
  }

  for (const m of voidItems) {
    const node: NodePosition = {
      mediaId: m.id,
      laneId: 'void',
      x: xByMediaId.get(m.id)!,
      y: voidLane.yCenter,
      isGhost: true,
    };
    voidNodes.push(node);
    voidNodeById.set(m.id, node);
  }

  voidNodes.sort((a, b) => a.x - b.x);
  for (let i = 1; i < voidNodes.length; i++) {
    const minX = voidNodes[i - 1].x + voidCardWidth + 20;
    if (voidNodes[i].x < minX) voidNodes[i].x = minX;
  }

  // Ruler ticks
  const rulerTicks: RulerTick[] = [];
  const MIN_TICK_GAP = 84;
  let lastTickX = -Infinity;
  let lastYearLabel = '';
  const majorYears = new Set([1943, 1962, 1973, 1995, 2000, 2008, 2010, 2012, 2014, 2016, 2018, 2021, 2023, 2024, 2025, 2026]);

  for (const m of sorted) {
    const x = xByMediaId.get(m.id)!;
    const yr = m.timeline_year_start;
    if (yr === null) continue;
    const label = yr < 0 ? `${Math.abs(yr)} BCE` : String(yr);
    if (label === lastYearLabel) continue;
    const isMajor = majorYears.has(yr);
    if (x - lastTickX >= MIN_TICK_GAP || (isMajor && x - lastTickX >= 56)) {
      rulerTicks.push({ key: `${m.id}-${label}`, label, x, isMajor });
      lastTickX = x;
      lastYearLabel = label;
    }
  }

  // Build subtle Saga / Phase bands (Infinity Saga P1–P3 vs Multiverse Saga P4–P6)
  // Group contiguous runs of ≥ 3 titles with the same saga (ignoring single outliers like Eyes of Wakanda / Captain Marvel)
  const sagaBands: SagaBand[] = [];
  let runKind: 'infinity' | 'multiverse' | null = null;
  let runStartIdx = 0;
  let runCount = 0;
  let runPhases = new Set<string>();

  const flushRun = (endIdx: number) => {
    if (runKind && runCount >= 3) {
      const firstX = xByMediaId.get(sorted[runStartIdx].id)!;
      const lastX = xByMediaId.get(sorted[endIdx].id)!;
      const phases = [...runPhases].filter(Boolean).sort();
      const phaseLabel =
        phases.length === 0
          ? ''
          : phases.length === 1
            ? ` · P${phases[0]}`
            : ` · P${phases[0]}–P${phases[phases.length - 1]}`;
      const baseLabel = runKind === 'infinity' ? 'Infinity Saga' : 'Multiverse Saga';
      sagaBands.push({
        key: `${runKind}-${runStartIdx}`,
        label: `${baseLabel}${phaseLabel}`,
        kind: runKind,
        xStart: firstX - slotStep * 0.42,
        xEnd: lastX + slotStep * 0.42,
      });
    }
  };

  sorted.forEach((m, idx) => {
    const k = m.saga === 'infinity' || m.saga === 'multiverse' ? m.saga : null;
    if (k && k === runKind) {
      runCount++;
      if (m.phase) runPhases.add(m.phase);
    } else if (!k && runKind && runCount >= 1) {
      // Allow short 1–2 non-MCU TV/legacy interludes inside a continuous saga run without fragmenting the band
      const nextSaga = sorted[idx + 1]?.saga;
      if (nextSaga === runKind) {
        return;
      }
      flushRun(idx - 1);
      runKind = null;
      runCount = 0;
      runPhases = new Set();
    } else {
      if (runKind) flushRun(idx - 1);
      runKind = k;
      runStartIdx = idx;
      runCount = k ? 1 : 0;
      runPhases = new Set(k && m.phase ? [m.phase] : []);
    }
  });
  if (runKind) flushRun(sorted.length - 1);

  const eraPositions = new Map<string, number>();
  for (const jump of ERA_JUMPS) {
    const match = sorted.find(
      (m) => m.timeline_year_start !== null && m.timeline_year_start >= jump.year,
    );
    const target = match ?? sorted[sorted.length - 1];
    if (target) {
      eraPositions.set(jump.id, Math.max(0, (xByMediaId.get(target.id) ?? 0) - 100));
    }
  }

  // ── Strict lane resolution: returns NULL for off-map / hidden realities! ──
  const resolveStrictLane = (earth: string): string | null => {
    if (earth === 'tva') return 'tva';
    if (earth === 'void') return 'void';
    if (visibleEarthSet.has(earth)) return earth;
    // Only earth-616-alt-* branches legitimately belong on the earth-616 trunk
    if (earth.startsWith('earth-616-alt-') && visibleEarthSet.has('earth-616')) {
      return 'earth-616';
    }
    return null;
  };

  // Strict year-to-card lookup on the exact lane (max 3 years tolerance, never random unrelated movies!)
  const findBestCardOnLane = (
    laneId: string,
    year: number | 'unknown' | 'outside_time',
    excludeMediaId?: string,
  ): MediaRow | null => {
    if (typeof year !== 'number') return null;
    if (laneId === 'tva' || laneId === 'void') return null;
    const candidates = sorted.filter((m) => {
      if (m.primary_earth !== laneId) return false;
      if (m.id === excludeMediaId) return false;
      return m.timeline_year_start !== null;
    });
    let best: MediaRow | null = null;
    let bestDist = Infinity;
    for (const m of candidates) {
      const start = m.timeline_year_start!;
      const end = m.timeline_year_end ?? start;
      const dist = year >= start && year <= end ? 0 : Math.min(Math.abs(year - start), Math.abs(year - end));
      if (dist < bestDist) {
        bestDist = dist;
        best = m;
      }
    }
    // Only snap when within 3 years (prevents snapping 1893->1896 wrong show, 2026->2023 wrong movie, etc.)
    if (!best || bestDist > 3) return null;
    return best;
  };

  // Curated canonical overrides for known cross-movie narrative connections where release/timeline years differ
  const CANONICAL_ENDPOINT: Record<string, { origin?: string; dest?: string }> = {
    'trv-020': { origin: 'sony-venom-002', dest: 'mcu-027' },       // Venom 2 post-credits -> No Way Home
    'trv-027': { origin: 'mcu-022', dest: 'mcu-dplus-loki-001' },   // Endgame (2012 Loki) -> Loki S1
    'trv-037': { origin: 'sony-tobey-003', dest: 'mcu-027' },       // Spider-Man 3 -> No Way Home
    'trv-038': { origin: 'sony-andrew-002', dest: 'mcu-027' },      // TASM 2 -> No Way Home
    'trv-039': { origin: 'mcu-027', dest: 'sony-tobey-003' },       // No Way Home -> Spider-Man 3
    'trv-040': { origin: 'mcu-027', dest: 'sony-andrew-002' },      // No Way Home -> TASM 2
    'trv-041': { origin: 'mcu-027', dest: 'sony-venom-003' },       // No Way Home -> Venom 3
    'trv-042': { origin: 'mcu-027', dest: 'sony-venom-003' },       // Venom 3 (from No Way Home)
    'trv-021': { origin: 'mcu-022', dest: 'mcu-007' },              // Endgame -> The Avengers (2012)
    'trv-023': { origin: 'mcu-022', dest: 'mcu-008' },              // Endgame -> Thor: The Dark World (2013)
    'trv-024': { origin: 'mcu-022', dest: 'mcu-011' },              // Endgame -> Guardians of the Galaxy (2014)
    'trv-025': { origin: 'mcu-011', dest: 'mcu-022' },              // 2014 Thanos -> Endgame
    'trv-026': { origin: 'mcu-022', dest: 'mcu-001' },              // Endgame -> Cap: First Avenger (1945)
    'trv-015': { origin: 'fox-xmen-012', dest: 'fox-xmen-003' },    // Deadpool 2 -> X-Men Origins (2009)
    // Avengers: Doomsday clean canonical links
    'trv-059': { origin: 'mcu-034', dest: 'mcu-039' },              // Deadpool & Wolverine -> Doomsday
    'trv-060': { origin: 'mcu-022', dest: 'mcu-039' },              // Steve Rogers (Endgame) -> Doomsday
    'trv-061': { origin: 'mcu-037', dest: 'mcu-039' },              // Fantastic Four: First Steps -> Doomsday
    'trv-062': { origin: 'mcu-039', dest: 'mcu-033' },              // Doomsday -> The Marvels (X-Men)
    'trv-063': { origin: 'mcu-039', dest: 'mcu-037' },              // Doomsday -> Fantastic Four: First Steps
    'trv-064': { origin: 'mcu-039', dest: 'mcu-dplus-loki-002' },   // Doomsday -> Loki S2 (Yggdrasil)
  };

  const arcs: ArcLayout[] = [];
  const localLoopMediaIds = new Set<string>();
  const sameLaneCount = new Map<string, number>();

  for (const ev of allEvents) {
    const ownerNode = primaryNodeById.get(ev.media_id);
    if (!ownerNode) continue; // owner is on a currently hidden minor Earth

    const kind: ArcLayout['kind'] = ev.is_post_credits ? 'post_credits' : ev.travel_type;
    const origLaneId = resolveStrictLane(ev.origin_earth);
    const destLaneId = resolveStrictLane(ev.destination_earth);

    // Case A: Destination or origin is off-map / hidden reality
    if (!origLaneId || !destLaneId) {
      const offMapEarth = !destLaneId ? ev.destination_earth : ev.origin_earth;
      const goingOut = !destLaneId;
      const x1 = ownerNode.x;
      const y1 = ownerNode.y;
      const stubDx = goingOut ? 22 : -22;
      const stubDy = -Math.min(34, Math.max(20, (laneById.get(ownerNode.laneId)?.height ?? 60) * 0.34));
      const x2 = x1 + stubDx;
      const y2 = y1 + stubDy;
      arcs.push({
        event: ev,
        x1,
        y1,
        x2,
        y2,
        pathD: `M ${x1} ${y1} Q ${x1} ${y2}, ${x2} ${y2}`,
        kind,
        routeType: 'stub',
        isCrossLane: false,
        originLane: ownerNode.laneId,
        destLane: offMapEarth,
        targetLabel: formatEarth(offMapEarth),
      });
      continue;
    }

    const origLane = laneById.get(origLaneId)!;
    const destLane = laneById.get(destLaneId)!;
    const override = CANONICAL_ENDPOINT[ev.event_id];

    // Resolve Origin Point
    let x1 = ownerNode.x;
    let y1 = ownerNode.y;
    let origIsCard = true;

    if (origLaneId === 'void' && voidNodeById.has(ev.media_id)) {
      const vn = voidNodeById.get(ev.media_id)!;
      x1 = vn.x;
      y1 = vn.y;
    } else if (origLaneId === 'tva') {
      if (ownerNode.laneId === 'tva') {
        x1 = ownerNode.x;
        y1 = ownerNode.y;
      } else {
        // Cross from Earth to TVA: drop straight to TVA band above the card!
        x1 = ownerNode.x;
        y1 = tvaLane.yCenter;
        origIsCard = false;
      }
    } else if (override?.origin && primaryNodeById.has(override.origin)) {
      const n = primaryNodeById.get(override.origin)!;
      x1 = n.x;
      y1 = n.y;
    } else if (origLaneId !== ownerNode.laneId) {
      const match = findBestCardOnLane(origLaneId, ev.origin_year, ev.media_id);
      if (match && primaryNodeById.has(match.id)) {
        const n = primaryNodeById.get(match.id)!;
        x1 = n.x;
        y1 = n.y;
      } else {
        x1 = ownerNode.x;
        y1 = origLane.yCenter;
        origIsCard = false;
      }
    } else if (ev.travel_type === 'time' || ev.travel_type === 'both') {
      const match = findBestCardOnLane(origLaneId, ev.origin_year, ev.media_id);
      const ownerMedia = mediaById.get(ev.media_id);
      if (match && ownerMedia && match.timeline_year_start !== ownerMedia.timeline_year_start) {
        const n = primaryNodeById.get(match.id)!;
        x1 = n.x;
        y1 = n.y;
      }
    }

    // Resolve Destination Point
    let x2 = ownerNode.x;
    let y2 = ownerNode.y;
    let destIsCard = true;

    if (destLaneId === 'void' && voidNodeById.has(ev.media_id)) {
      const vn = voidNodeById.get(ev.media_id)!;
      x2 = vn.x;
      y2 = vn.y;
    } else if (destLaneId === 'tva') {
      if (ownerNode.laneId === 'tva') {
        x2 = ownerNode.x;
        y2 = ownerNode.y;
      } else {
        x2 = ownerNode.x;
        y2 = tvaLane.yCenter;
        destIsCard = false;
      }
    } else if (override?.dest && primaryNodeById.has(override.dest)) {
      const n = primaryNodeById.get(override.dest)!;
      x2 = n.x;
      y2 = n.y;
    } else if (destLaneId !== ownerNode.laneId) {
      const match = findBestCardOnLane(destLaneId, ev.destination_year, ev.media_id);
      if (match && primaryNodeById.has(match.id)) {
        const n = primaryNodeById.get(match.id)!;
        x2 = n.x;
        y2 = n.y;
      } else {
        x2 = ownerNode.x;
        y2 = destLane.yCenter;
        destIsCard = false;
      }
    } else if (ev.travel_type === 'time' || ev.travel_type === 'both') {
      const match = findBestCardOnLane(destLaneId, ev.destination_year, ev.media_id);
      const ownerMedia = mediaById.get(ev.media_id);
      if (match && ownerMedia && match.timeline_year_start !== ownerMedia.timeline_year_start) {
        const n = primaryNodeById.get(match.id)!;
        x2 = n.x;
        y2 = n.y;
      }
    }

    const isCrossLane = origLaneId !== destLaneId;
    const dx = Math.abs(x2 - x1);
    const dy = Math.abs(y2 - y1);

    // ── Eliminate ugly self-loops ("movie coming out of itself and going back into itself") ──
    if (!isCrossLane && dx < 20 && dy < 20) {
      localLoopMediaIds.add(ev.media_id);
      continue;
    }

    const routeType: ArcLayout['routeType'] = origIsCard && destIsCard ? 'card' : 'rail';

    let pathD: string;
    if (!isCrossLane) {
      // Clean same-rail temporal arc arching above/below the rail
      const bucketKey = `${origLaneId}:${Math.round(Math.min(x1, x2) / 260)}`;
      const idx = sameLaneCount.get(bucketKey) ?? 0;
      sameLaneCount.set(bucketKey, idx + 1);
      const goAbove = idx % 2 === 0;
      const maxLift = Math.max(24, Math.min(58, origLane.height * 0.52));
      const arcLift = Math.min(maxLift, 22 + Math.sqrt(dx) * 0.85);
      const cy = goAbove ? y1 - arcLift : y1 + arcLift;
      const cpx1 = x1 + (x2 - x1) * 0.25;
      const cpx2 = x1 + (x2 - x1) * 0.75;
      pathD = `M ${x1} ${y1} C ${cpx1} ${cy}, ${cpx2} ${cy}, ${x2} ${y2}`;
    } else if (dx < 24) {
      // Clean crisp vertical bridge between rails (TVA <-> Void, movie <-> rail drop)
      const curve = ev.travel_type === 'both' ? 18 : 10;
      const dir = x1 % 2 === 0 ? 1 : -1;
      pathD = `M ${x1} ${y1} C ${x1 + curve * dir} ${y1 + (y2 - y1) * 0.35}, ${x2 + curve * dir} ${y1 + (y2 - y1) * 0.65}, ${x2} ${y2}`;
    } else {
      // Smooth rounded cubic Bezier cross-reality bridge
      const cpx1 = x1 + (x2 - x1) * 0.14;
      const cpx2 = x1 + (x2 - x1) * 0.86;
      const cpy1 = y1 + (y2 - y1) * 0.55;
      const cpy2 = y1 + (y2 - y1) * 0.45;
      pathD = `M ${x1} ${y1} C ${cpx1} ${cpy1}, ${cpx2} ${cpy2}, ${x2} ${y2}`;
    }

    arcs.push({
      event: ev,
      x1,
      y1,
      x2,
      y2,
      pathD,
      kind,
      routeType,
      isCrossLane,
      originLane: origLaneId,
      destLane: destLaneId,
    });
  }

  // Emit green 'prerequisite' arcs from marvel_prerequisites.csv (hidden at rest, shown on hover/selection!)
  for (const m of sorted) {
    const targetNode = primaryNodeById.get(m.id) ?? voidNodeById.get(m.id);
    if (!targetNode) continue;
    const prereq = prereqsByMedia.get(m.id);
    if (!prereq || prereq.direct_prereq_ids.length === 0) continue;

    prereq.direct_prereq_ids.forEach((pid, idx) => {
      const srcNode = primaryNodeById.get(pid) ?? voidNodeById.get(pid);
      if (!srcNode || pid === m.id) return;
      const x1 = srcNode.x;
      const y1 = srcNode.y;
      const x2 = targetNode.x;
      const y2 = targetNode.y;
      const isCrossLane = srcNode.laneId !== targetNode.laneId;
      const dx = Math.abs(x2 - x1);

      let pathD: string;
      if (!isCrossLane) {
        const arcLift = Math.min(62, 24 + Math.sqrt(dx) * 0.72) + (idx % 2) * 8;
        const cy = y1 + arcLift; // arch gracefully BELOW the rail so it stays distinct from time-travel arcs above!
        pathD = `M ${x1} ${y1} C ${x1 + (x2 - x1) * 0.25} ${cy}, ${x1 + (x2 - x1) * 0.75} ${cy}, ${x2} ${y2}`;
      } else {
        const cpx1 = x1 + (x2 - x1) * 0.14;
        const cpx2 = x1 + (x2 - x1) * 0.86;
        pathD = `M ${x1} ${y1} C ${cpx1} ${y1 + (y2 - y1) * 0.55}, ${cpx2} ${y1 + (y2 - y1) * 0.45}, ${x2} ${y2}`;
      }

      arcs.push({
        event: {
          event_id: `prereq:${m.id}:${pid}`,
          media_id: m.id,
          travel_type: 'time',
          travelers: [],
          origin_earth: srcNode.laneId,
          origin_year: 'unknown',
          origin_year_raw: '',
          destination_earth: targetNode.laneId,
          destination_year: 'unknown',
          destination_year_raw: '',
          method: prereq.reason || 'Direct prerequisite',
          is_post_credits: false,
        },
        x1,
        y1,
        x2,
        y2,
        pathD,
        kind: 'prerequisite',
        routeType: 'card',
        isCrossLane,
        originLane: srcNode.laneId,
        destLane: targetNode.laneId,
      });
    });
  }

  return {
    canvasWidth,
    totalHeight,
    viewportHeight: safeH,
    isOverview,
    cardMode,
    cardWidth,
    cardHeight,
    posterHeight,
    voidCardWidth,
    voidCardHeight,
    voidPosterHeight,
    slotStep,
    lanes,
    laneById,
    primaryNodes,
    primaryNodeById,
    tvaNodes,
    voidNodes,
    rulerTicks,
    sagaBands,
    eraPositions,
    arcs,
    localLoopMediaIds,
    hiddenMinorCount: minorEarthIds.length - visibleEarthIds.filter((id) => minorEarthIds.includes(id)).length,
    minorEarthIds,
  };
}

export function getConnectedMediaIds(mediaId: string): Set<string> {
  const connected = new Set<string>([mediaId]);
  const owned = eventsByMedia.get(mediaId) ?? [];
  for (const e of owned) connected.add(e.media_id);
  return connected;
}

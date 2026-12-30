import { useEffect, useMemo, useState } from 'react';
import { FileText, ListOrdered, X } from 'lucide-react';
import { eventsByMedia, mediaById, prereqsByMedia } from '../data/loadData';
import type { MediaRow, TravelEventRow } from '../data/types';
import {
  TRAVEL_TYPE_LABELS,
  formatEarth,
  formatMethod,
  formatShortTitle,
  formatYear,
  getTravelVisualKind,
} from '../lib/format';
import { PosterImage } from './PosterCard';

interface ConnectionFocusMapProps {
  mediaId: string;
  onClose: () => void;
  onSelectMedia: (mediaId: string) => void;
  onOpenDetails: () => void;
}

type VisualKind = 'multiverse' | 'time' | 'both' | 'post_credits' | 'prerequisite';

interface OrbitNode {
  id: string;
  mediaId: string | null;
  media?: MediaRow;
  label: string;
  subLabel: string;
  earthKind: 'tva' | 'void' | 'earth' | 'offmap' | 'prereq';
  event?: TravelEventRow;
  prereqReason?: string;
  visualKind: VisualKind;
  direction: 'in' | 'out' | 'loop';
  isPrereq: boolean;
  x: number;
  y: number;
  delayMs: number;
}

const STROKE_COLORS: Record<VisualKind, string> = {
  multiverse: '#2563EB',
  time: '#D97706',
  both: '#2563EB',
  post_credits: '#7C3AED',
  prerequisite: '#059669',
};

/** Canonical film-to-film mapping for known cross-movie narrative jumps */
const CANONICAL_ENDPOINT: Record<string, { origin?: string; dest?: string }> = {
  'trv-020': { origin: 'sony-venom-002', dest: 'mcu-027' },
  'trv-027': { origin: 'mcu-022', dest: 'mcu-dplus-loki-001' },
  'trv-037': { origin: 'sony-tobey-003', dest: 'mcu-027' },
  'trv-038': { origin: 'sony-andrew-002', dest: 'mcu-027' },
  'trv-039': { origin: 'mcu-027', dest: 'sony-tobey-003' },
  'trv-040': { origin: 'mcu-027', dest: 'sony-andrew-002' },
  'trv-041': { origin: 'mcu-027', dest: 'sony-venom-003' },
  'trv-042': { origin: 'mcu-027', dest: 'sony-venom-003' },
  'trv-021': { origin: 'mcu-022', dest: 'mcu-007' },
  'trv-023': { origin: 'mcu-022', dest: 'mcu-008' },
  'trv-024': { origin: 'mcu-022', dest: 'mcu-011' },
  'trv-025': { origin: 'mcu-011', dest: 'mcu-022' },
  'trv-026': { origin: 'mcu-022', dest: 'mcu-001' },
  'trv-015': { origin: 'fox-xmen-012', dest: 'fox-xmen-003' },
  // Avengers: Doomsday clean canonical poster links
  'trv-059': { origin: 'mcu-034', dest: 'mcu-039' },
  'trv-060': { origin: 'mcu-022', dest: 'mcu-039' },
  'trv-061': { origin: 'mcu-037', dest: 'mcu-039' },
  'trv-062': { origin: 'mcu-039', dest: 'mcu-033' },
  'trv-063': { origin: 'mcu-039', dest: 'mcu-037' },
  'trv-064': { origin: 'mcu-039', dest: 'mcu-dplus-loki-002' },
};

function getEarthKind(earth: string): OrbitNode['earthKind'] {
  if (earth === 'tva') return 'tva';
  if (earth === 'void') return 'void';
  if (earth.startsWith('earth-') && !earth.includes('sinister') && earth !== 'earth-multiverse') {
    return 'earth';
  }
  return 'offmap';
}

export function ConnectionFocusMap({
  mediaId,
  onClose,
  onSelectMedia,
  onOpenDetails,
}: ConnectionFocusMapProps) {
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [entered, setEntered] = useState(false);
  const [showFullChain, setShowFullChain] = useState(false);

  useEffect(() => {
    setEntered(false);
    setHoveredNodeId(null);
    setShowFullChain(false);
    const raf = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(raf);
  }, [mediaId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const media = mediaById.get(mediaId);
  const ownedEvents = eventsByMedia.get(mediaId) ?? [];
  const prereq = prereqsByMedia.get(mediaId);

  // Full recursive watch chain (BFS over marvel_prerequisites.csv) sorted chronologically
  const fullWatchChain = useMemo(() => {
    if (!media || !prereq || prereq.direct_prereq_ids.length === 0) return [];
    const directSet = new Set(prereq.direct_prereq_ids);
    const visited = new Set<string>([media.id]);
    const queue: string[] = [...prereq.direct_prereq_ids];
    const collected: { media: MediaRow; isDirect: boolean }[] = [];

    while (queue.length > 0) {
      const id = queue.shift()!;
      if (visited.has(id)) continue;
      visited.add(id);
      const pm = mediaById.get(id);
      if (!pm) continue;
      collected.push({ media: pm, isDirect: directSet.has(id) });
      const parentPrereq = prereqsByMedia.get(id);
      if (parentPrereq) {
        for (const nextId of parentPrereq.direct_prereq_ids) {
          if (!visited.has(nextId)) queue.push(nextId);
        }
      }
    }

    collected.sort((a, b) => a.media.release_year - b.media.release_year || a.media.chronological_order - b.media.chronological_order);
    return collected;
  }, [media, prereq]);

  const W = 1000;
  const H = 620;
  const CX = W / 2;
  const CY = H / 2;

  const { nodes, travelCount, prereqCount } = useMemo(() => {
    if (!media) return { nodes: [] as OrbitNode[], travelCount: 0, prereqCount: 0 };

    const raw: Omit<OrbitNode, 'x' | 'y' | 'delayMs'>[] = [];
    const seenMediaIds = new Set<string>([media.id]);
    const seenLabels = new Set<string>();

    // 1. Add travel jump connections (deduplicated so Fantastic Four never shows up twice!)
    for (const ev of ownedEvents) {
      // Skip raw placeholder incursion noise in Doomsday constellation
      if (ev.event_id === 'trv-065') continue;

      const override = CANONICAL_ENDPOINT[ev.event_id];
      const visualKind: VisualKind = getTravelVisualKind(ev);

      let targetMediaId: string | null = null;
      let targetEarth = ev.destination_earth;
      let targetYear = ev.destination_year;
      let direction: OrbitNode['direction'] = 'out';

      if (override?.dest && override.dest !== media.id) {
        targetMediaId = override.dest;
        direction = 'out';
      } else if (override?.origin && override.origin !== media.id) {
        targetMediaId = override.origin;
        targetEarth = ev.origin_earth;
        targetYear = ev.origin_year;
        direction = 'in';
      } else if (ev.origin_earth !== media.primary_earth && ev.destination_earth === media.primary_earth) {
        targetEarth = ev.origin_earth;
        targetYear = ev.origin_year;
        direction = 'in';
      } else if (ev.origin_earth === ev.destination_earth && ev.origin_year === ev.destination_year) {
        direction = 'loop';
      }

      const targetMedia = targetMediaId ? mediaById.get(targetMediaId) : undefined;
      const label = targetMedia ? formatShortTitle(targetMedia.title) : formatEarth(targetEarth);

      if (targetMediaId) {
        if (seenMediaIds.has(targetMediaId)) continue;
        seenMediaIds.add(targetMediaId);
      } else {
        if (seenLabels.has(label)) continue;
        seenLabels.add(label);
      }

      const subLabel = targetMedia
        ? `${targetMedia.release_year} · ${formatEarth(targetMedia.primary_earth)}`
        : `${formatYear(targetYear)} · ${formatMethod(ev.method)}`;

      raw.push({
        id: ev.event_id,
        mediaId: targetMediaId,
        media: targetMedia,
        label,
        subLabel,
        earthKind: getEarthKind(targetMedia?.primary_earth ?? targetEarth),
        event: ev,
        visualKind,
        direction,
        isPrereq: false,
      });
    }

    const tCount = raw.length;

    // 2. Add direct must-watch PREREQUISITES (emerald green arrow pointing IN -> center!)
    let pCount = 0;
    if (prereq && prereq.direct_prereq_ids.length > 0) {
      for (const pid of prereq.direct_prereq_ids) {
        const pm = mediaById.get(pid);
        if (!pm) continue;
        if (seenMediaIds.has(pid)) {
          // If already present as a travel node, mark it cleanly as also being a prerequisite!
          const existing = raw.find((r) => r.mediaId === pid);
          if (existing) {
            existing.isPrereq = true;
            existing.prereqReason = prereq.reason;
            pCount++;
          }
          continue;
        }
        seenMediaIds.add(pid);
        raw.push({
          id: `prereq:${media.id}:${pid}`,
          mediaId: pid,
          media: pm,
          label: formatShortTitle(pm.title),
          subLabel: `${pm.release_year} · Prerequisite`,
          earthKind: 'prereq',
          prereqReason: prereq.reason,
          visualKind: 'prerequisite',
          direction: 'in',
          isPrereq: true,
        });
        pCount++;
      }
    }

    // Group cleanly into semantic zones:
    // Top = TVA, Bottom = The Void / Battleworld / Loops, Left = Incoming & Prerequisites, Right = Outgoing
    const topList = raw.filter((n) => n.earthKind === 'tva');
    const bottomList = raw.filter(
      (n) =>
        n.earthKind === 'void' ||
        n.direction === 'loop' ||
        n.label.toLowerCase().includes('battleworld'),
    );
    const rest = raw.filter((n) => !topList.includes(n) && !bottomList.includes(n));
    const leftList = rest.filter((n) => n.direction === 'in');
    const rightList = rest.filter((n) => n.direction === 'out');

    // Balance sides cleanly so no side ever stacks too densely
    while (leftList.length - rightList.length > 2 && leftList.length > 2) {
      rightList.push(leftList.pop()!);
    }
    while (rightList.length - leftList.length > 2 && rightList.length > 2) {
      leftList.push(rightList.pop()!);
    }

    const placed: OrbitNode[] = [];
    const placeArc = (
      list: typeof raw,
      centerAngleDeg: number,
      spreadDeg: number,
      rx: number,
      ry: number,
      baseDelay: number,
    ) => {
      const count = list.length;
      if (count === 0) return;
      list.forEach((item, idx) => {
        const t = count === 1 ? 0 : idx / (count - 1) - 0.5;
        const deg = centerAngleDeg + t * spreadDeg;
        const rad = (deg * Math.PI) / 180;
        placed.push({
          ...item,
          x: CX + Math.cos(rad) * rx,
          y: CY + Math.sin(rad) * ry,
          delayMs: baseDelay + idx * 50,
        });
      });
    };

    placeArc(leftList, 180, Math.min(132, Math.max(0, (leftList.length - 1) * 44)), 352, 224, 30);
    placeArc(rightList, 0, Math.min(132, Math.max(0, (rightList.length - 1) * 44)), 352, 224, 30);
    placeArc(topList, -90, Math.min(64, Math.max(0, (topList.length - 1) * 44)), 250, 215, 70);
    placeArc(bottomList, 90, Math.min(82, Math.max(0, (bottomList.length - 1) * 46)), 260, 225, 70);

    return { nodes: placed, travelCount: tCount, prereqCount: pCount };
  }, [media, ownedEvents, prereq, CX, CY]);

  if (!media) return null;

  const activeNode = nodes.find((n) => n.id === hoveredNodeId) ?? null;

  return (
    <div
      className="focus-map-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Connections for ${media.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="focus-map-shell">
        <div className="focus-map-header">
          <div className="focus-map-heading">
            <span className="focus-map-kicker">Connection Map</span>
            <h2 className="focus-map-title">{media.title}</h2>
            <span className="focus-map-count">
              {travelCount > 0 ? `${travelCount} ${travelCount === 1 ? 'jump' : 'jumps'}` : ''}
              {travelCount > 0 && prereqCount > 0 ? ' · ' : ''}
              {prereqCount > 0 ? `${prereqCount} must-watch prereq${prereqCount === 1 ? '' : 's'}` : ''}
            </span>
          </div>

          <div className="focus-map-actions">
            {fullWatchChain.length > 0 && (
              <button
                type="button"
                className={`tb-btn ${showFullChain ? 'is-prereqs-bold' : ''}`}
                onClick={() => setShowFullChain((v) => !v)}
                aria-pressed={showFullChain}
              >
                <ListOrdered size={13} strokeWidth={1.8} />
                <span>Full Chain ({fullWatchChain.length})</span>
              </button>
            )}
            <button type="button" className="tb-btn" onClick={onOpenDetails}>
              <FileText size={13} strokeWidth={1.8} />
              <span>Full Details</span>
            </button>
            <button
              type="button"
              className="tb-btn tb-btn-icon"
              onClick={onClose}
              aria-label="Close connection map"
              title="Close (Esc)"
            >
              <X size={15} strokeWidth={1.8} />
            </button>
          </div>
        </div>

        <div className="focus-map-stage">
          <svg
            className="focus-map-svg"
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
          >
            <defs>
              <marker id="fm-arrow-multiverse" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M1 1.5L6.5 4L1 6.5z" fill="#2563EB" />
              </marker>
              <marker id="fm-arrow-time" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M1 1.5L6.5 4L1 6.5z" fill="#D97706" />
              </marker>
              <marker id="fm-arrow-post" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M1 1.5L6.5 4L1 6.5z" fill="#7C3AED" />
              </marker>
              <marker id="fm-arrow-prereq" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M1 1.5L6.5 4L1 6.5z" fill="#059669" />
              </marker>
            </defs>

            <ellipse
              className="focus-orbit-ring"
              cx={CX}
              cy={CY}
              rx={352}
              ry={224}
              fill="none"
              stroke="#F4F4F5"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />

            {nodes.map((node) => {
              const stroke = STROKE_COLORS[node.visualKind];
              const isIn = node.direction === 'in';
              const x1 = isIn ? node.x : CX;
              const y1 = isIn ? node.y : CY;
              const x2 = isIn ? CX : node.x;
              const y2 = isIn ? CY : node.y;

              const mx = (x1 + x2) / 2;
              const my = (y1 + y2) / 2;
              const perpX = -(y2 - y1) * 0.08;
              const perpY = (x2 - x1) * 0.08;
              const pathD = `M ${x1} ${y1} Q ${mx + perpX} ${my + perpY}, ${x2} ${y2}`;

              const isHovered = hoveredNodeId === node.id;
              const dimmed = Boolean(hoveredNodeId && !isHovered);
              const dash =
                node.visualKind === 'time'
                  ? '6 4'
                  : node.visualKind === 'post_credits'
                    ? '2.5 4'
                    : node.visualKind === 'prerequisite'
                      ? '3.5 3.5'
                      : undefined;
              const marker =
                node.visualKind === 'time'
                  ? 'url(#fm-arrow-time)'
                  : node.visualKind === 'post_credits'
                    ? 'url(#fm-arrow-post)'
                    : node.visualKind === 'prerequisite'
                      ? 'url(#fm-arrow-prereq)'
                      : 'url(#fm-arrow-multiverse)';

              return (
                <g
                  key={node.id}
                  style={{
                    opacity: entered ? (dimmed ? 0.14 : 0.92) : 0,
                    transition: `opacity 380ms ease ${node.delayMs}ms`,
                  }}
                >
                  <path
                    d={pathD}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={isHovered ? 3 : node.visualKind === 'both' ? 2.6 : 2}
                    strokeDasharray={dash}
                    markerEnd={marker}
                  />
                  {node.visualKind === 'both' && (
                    <path
                      d={pathD}
                      fill="none"
                      stroke="#D97706"
                      strokeWidth={isHovered ? 1.5 : 1.2}
                      strokeDasharray="5 5"
                      className="is-flow-dash"
                    />
                  )}
                  <circle r="3.2" fill={stroke} stroke="var(--bg)" strokeWidth="1.4">
                    <animateMotion dur="2.1s" repeatCount="indefinite" path={pathD} />
                  </circle>
                </g>
              );
            })}
          </svg>

          {/* Center Anchor Poster */}
          <div className={`focus-center-card ${entered ? 'is-entered' : ''}`}>
            <div className="focus-center-poster">
              <PosterImage media={media} />
            </div>
            <div className="focus-center-caption">
              <span className="focus-center-title">{formatShortTitle(media.title)}</span>
              <span className="focus-center-meta">
                {media.release_year} · {formatEarth(media.primary_earth)}
              </span>
            </div>
          </div>

          {/* Orbiting Connected Movie / Realm / Prerequisite Nodes */}
          {nodes.map((node) => {
            const leftPct = (node.x / W) * 100;
            const topPct = (node.y / H) * 100;
            const isHovered = hoveredNodeId === node.id;
            const dimmed = Boolean(hoveredNodeId && !isHovered);
            const canHop = Boolean(node.mediaId);

            const startDx = (node.x - CX) * 0.28;
            const startDy = (node.y - CY) * 0.28;

            return (
              <button
                key={node.id}
                type="button"
                className={[
                  'focus-orbit-node',
                  `is-${node.earthKind}`,
                  canHop && 'is-clickable',
                  isHovered && 'is-hovered',
                  dimmed && 'is-dimmed',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  transform: entered
                    ? 'translate(-50%, -50%) scale(1)'
                    : `translate(calc(-50% + ${startDx}px), calc(-50% + ${startDy}px)) scale(0.84)`,
                  opacity: entered ? (dimmed ? 0.35 : 1) : 0,
                  transitionDelay: entered ? `${node.delayMs}ms` : '0ms',
                }}
                onMouseEnter={() => setHoveredNodeId(node.id)}
                onMouseLeave={() => setHoveredNodeId(null)}
                onClick={() => canHop && node.mediaId && onSelectMedia(node.mediaId)}
                disabled={!canHop}
                title={canHop ? `Jump to ${node.label}` : node.label}
              >
                {node.media ? (
                  <div className="focus-orbit-thumb">
                    <PosterImage media={node.media} isCompact />
                  </div>
                ) : (
                  <span
                    className="focus-orbit-dot"
                    style={{ background: STROKE_COLORS[node.visualKind] }}
                    aria-hidden="true"
                  />
                )}
                <div className="focus-orbit-info">
                  <div className="focus-orbit-label-row">
                    <span className="focus-orbit-label">{node.label}</span>
                    {node.isPrereq && <span className="prereq-mini-badge">PREREQ</span>}
                  </div>
                  <span className="focus-orbit-sub">{node.subLabel}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Optional recursive Full Watch Chain strip (sorted by release order) */}
        {showFullChain && fullWatchChain.length > 0 && (
          <div className="full-chain-panel" role="region" aria-label="Full prerequisite watch chain">
            <div className="full-chain-head">
              <span className="full-chain-title">
                Full Watch Order before {formatShortTitle(media.title)} ({fullWatchChain.length} titles)
              </span>
              <span className="full-chain-legend">
                <span className="prereq-mini-badge">Direct</span> must-watch · earlier = background
              </span>
            </div>
            <div className="full-chain-list">
              {fullWatchChain.map((item, idx) => (
                <button
                  key={`chain-${item.media.id}`}
                  type="button"
                  className={`full-chain-chip ${item.isDirect ? 'is-direct' : ''}`}
                  onClick={() => onSelectMedia(item.media.id)}
                  title={`${item.media.title} (${item.media.release_year})`}
                >
                  <span className="full-chain-num">{idx + 1}</span>
                  <span className="full-chain-name">{formatShortTitle(item.media.title)}</span>
                  <span className="full-chain-yr">{item.media.release_year}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="focus-map-footer">
          {activeNode ? (
            activeNode.event ? (
              <div className="focus-map-detail-line">
                <span className={`travel-type-tag ${activeNode.visualKind}`}>
                  {activeNode.event.is_post_credits
                    ? `Post-Credits · ${TRAVEL_TYPE_LABELS[activeNode.event.travel_type]}`
                    : TRAVEL_TYPE_LABELS[activeNode.event.travel_type]}
                </span>
                {activeNode.isPrereq && <span className="prereq-mini-badge">PREREQ</span>}
                <span>
                  <strong>{formatEarth(activeNode.event.origin_earth)}</strong> →{' '}
                  <strong>{formatEarth(activeNode.event.destination_earth)}</strong>
                </span>
                <span style={{ color: 'var(--text-muted)' }}>
                  Travelers: {activeNode.event.travelers.slice(0, 4).join(', ')}
                  {activeNode.event.travelers.length > 4 ? ` +${activeNode.event.travelers.length - 4}` : ''}
                </span>
              </div>
            ) : (
              <div className="focus-map-detail-line">
                <span className="prereq-mini-badge">MUST-WATCH PREREQ</span>
                <span>{activeNode.prereqReason || 'Direct prerequisite for understanding this story.'}</span>
              </div>
            )
          ) : (
            <span className="focus-map-hint">
              Green arrows = direct prerequisites · Blue/Amber/Violet = travel jumps · Click any movie to re-center · Esc to close
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

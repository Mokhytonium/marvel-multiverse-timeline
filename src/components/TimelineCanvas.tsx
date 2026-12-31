import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { mediaById } from '../data/loadData';
import { EARTH_SUBTITLES } from '../lib/format';
import { RULER_HEIGHT, type TimelineLayout } from '../lib/timelineLayout';
import { OverviewTooltip } from './OverviewTooltip';
import { PosterCard } from './PosterCard';
import { TravelArcsLayer } from './TravelArcsLayer';

/** Curated concise micro-labels for key landmarks/hubs shown cleanly in Fit All overview mode */
const OVERVIEW_LANDMARK_LABELS: Record<string, string> = {
  'mcu-001': 'Cap 1',
  'mcu-003': 'Iron Man',
  'mcu-007': 'Avengers',
  'mcu-013': 'Ultron',
  'mcu-015': 'Civil War',
  'mcu-018': 'Dr. Strange',
  'mcu-021': 'Infinity War',
  'mcu-022': 'Endgame',
  'mcu-027': 'No Way Home',
  'mcu-028': 'MoM',
  'mcu-031': 'Quantumania',
  'mcu-033': 'The Marvels',
  'mcu-036': 'Thunderbolts*',
  'mcu-037': 'F4',
  'mcu-039': 'Doomsday',
  'mcu-dplus-loki-001': 'Loki S1',
  'mcu-dplus-loki-002': 'Loki S2',
  'mcu-dplus-wv-001': 'WandaVision',
  'mcu-034': 'DP & Wolv.',
  'fox-xmen-001': 'First Class',
  'fox-xmen-002': 'DoFP',
  'fox-xmen-006': 'X-Men',
  'fox-xmen-013': 'Logan',
  'sony-tobey-001': 'SM 1',
  'sony-tobey-003': 'SM 3',
  'sony-andrew-001': 'TASM 1',
  'sony-andrew-002': 'TASM 2',
  'sony-venom-001': 'Venom 1',
  'sony-venom-002': 'Venom 2',
  'sony-venom-003': 'Venom 3',
};

interface TimelineCanvasProps {
  viewportRef: React.RefObject<HTMLDivElement>;
  layout: TimelineLayout;
  matchedMediaIds: Set<string>;
  hasSearchOrFilter: boolean;
  selectedMediaId: string | null;
  pulseMediaId: string | null;
  hoveredMediaId: string | null;
  highlightedEventIds: Set<string> | null;
  focusedMediaIds: Set<string> | null;
  watchedSet?: Set<string>;
  spoilerHiddenIds?: Set<string>;
  journeyPath?: string | null;
  onSelectMedia: (mediaId: string) => void;
  onToggleWatched?: (mediaId: string) => void;
  onHoverMedia: (mediaId: string | null) => void;
  onJumpToX: (x: number) => void;
  onScrollChange?: (scrollLeft: number, clientWidth: number) => void;
  overviewBoldLines?: boolean;
  overviewBoldPrereqs?: boolean;
}

export function TimelineCanvas({
  viewportRef,
  layout,
  matchedMediaIds,
  hasSearchOrFilter,
  selectedMediaId,
  pulseMediaId,
  hoveredMediaId,
  highlightedEventIds,
  focusedMediaIds,
  watchedSet,
  spoilerHiddenIds,
  journeyPath = null,
  onSelectMedia,
  onToggleWatched,
  onHoverMedia,
  onJumpToX,
  onScrollChange,
  overviewBoldLines = false,
  overviewBoldPrereqs = false,
}: TimelineCanvasProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{ startX: number; scrollLeft: number; moved: boolean } | null>(null);

  const focusedMediaId = hoveredMediaId ?? selectedMediaId;
  const hasFocus = Boolean(focusedMediaId || highlightedEventIds);

  // Strictly horizontal scroll (disabled in Fit All overview mode since everything fits on one screen!)
  const handleWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (layout.isOverview) return;
    const el = viewportRef.current;
    if (!el || e.ctrlKey || e.metaKey) return;
    if (Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    }
  };

  // Horizontal click-and-drag panning
  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (layout.isOverview) return;
    const el = viewportRef.current;
    if (!el || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, input, select, a')) return;
    dragRef.current = {
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
    el.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (layout.isOverview) {
      setPointerPos({ x: e.clientX, y: e.clientY });
      return;
    }
    const el = viewportRef.current;
    const state = dragRef.current;
    if (!el || !state) return;
    const dx = e.clientX - state.startX;
    if (Math.abs(dx) > 3) state.moved = true;
    el.scrollLeft = state.scrollLeft - dx;
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    if (el && dragRef.current) {
      try {
        el.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
    }
    dragRef.current = null;
    setIsDragging(false);
  };

  const getLaneFirstX = (laneId: string): number | null => {
    if (laneId === 'tva') return layout.tvaNodes[0]?.x ?? null;
    if (laneId === 'void') return layout.voidNodes[0]?.x ?? null;
    return layout.primaryNodes.find((n) => n.laneId === laneId)?.x ?? null;
  };

  const isDense = layout.lanes.length > 9;

  // Compute collision-free staggered label rows for landmark hubs in Fit All mode
  const overviewLabelPlacements = new Map<string, { label: string; row: 'top' | 'bottom' | 'top-far' | 'bottom-far' }>();
  if (layout.isOverview) {
    const byLane = new Map<string, { mediaId: string; x: number; label: string }[]>();
    for (const node of layout.primaryNodes) {
      const lbl = OVERVIEW_LANDMARK_LABELS[node.mediaId];
      if (!lbl) continue;
      const list = byLane.get(node.laneId) ?? [];
      list.push({ mediaId: node.mediaId, x: node.x, label: lbl });
      byLane.set(node.laneId, list);
    }
    const rowCycle: ('top' | 'bottom' | 'top-far' | 'bottom-far')[] = ['top', 'bottom', 'top-far', 'bottom-far'];
    for (const list of byLane.values()) {
      list.sort((a, b) => a.x - b.x);
      const lastXByRow: Record<string, number> = { top: -999, bottom: -999, 'top-far': -999, 'bottom-far': -999 };
      for (const item of list) {
        const minGap = Math.max(52, item.label.length * 5.2 + 12);
        const chosen = rowCycle.find((r) => item.x - lastXByRow[r] >= minGap);
        if (chosen) {
          overviewLabelPlacements.set(item.mediaId, { label: item.label, row: chosen });
          lastXByRow[chosen] = item.x;
        }
      }
    }
  }

  const hoveredOverviewMedia = layout.isOverview && hoveredMediaId ? mediaById.get(hoveredMediaId) ?? null : null;

  return (
    <div
      ref={viewportRef}
      data-tour="timeline-canvas"
      className={`timeline-viewport ${isDragging ? 'is-dragging' : ''} ${isDense ? 'is-dense' : ''} ${layout.isOverview ? 'is-overview' : ''}`}
      onScroll={(e) => {
        if (onScrollChange) {
          const el = e.currentTarget;
          onScrollChange(el.scrollLeft, el.clientWidth);
        }
      }}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <div className="timeline-inner" style={{ height: `${layout.totalHeight}px` }}>
        {/* ── Sticky Left Sidebar Column ── */}
        <aside className="rail-sidebar" style={{ height: `${layout.totalHeight}px` }}>
          <div className="sidebar-corner" style={{ height: `${RULER_HEIGHT}px` }}>
            <span>Realities</span>
            <span>#</span>
          </div>

          {layout.lanes.map((lane) => {
            const firstX = getLaneFirstX(lane.id);
            const showLocate =
              !layout.isOverview &&
              firstX !== null &&
              !isDense &&
              lane.height >= 64 &&
              (lane.kind !== 'earth' || lane.itemCount <= 12);
            const subtitle = EARTH_SUBTITLES[lane.id];
            const showSubtitle = !isDense && lane.height >= 66 && lane.kind === 'earth' && Boolean(subtitle);
            const showBadge = lane.height >= 50 && (lane.kind === 'tva' || lane.kind === 'void');

            const cellClass = [
              'sidebar-lane-cell',
              lane.kind === 'tva' && 'is-tva',
              lane.kind === 'void' && 'is-void',
              lane.isPrimaryTrunk && 'is-trunk',
              lane.height < 52 && 'is-slim',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <div
                key={lane.id}
                className={cellClass}
                style={{ top: `${lane.yTop}px`, height: `${lane.height}px` }}
                title={`${lane.label} (${lane.itemCount})`}
              >
                <div className="sidebar-lane-top">
                  <span className="sidebar-lane-name">{lane.label}</span>
                  <div className="sidebar-lane-right">
                    {layout.isOverview || showLocate ? null : firstX !== null && lane.itemCount <= 12 && (
                      <button
                        type="button"
                        className="sidebar-inline-jump"
                        onClick={() => onJumpToX(Math.max(0, firstX - 180))}
                        title={`Locate ${lane.label}`}
                        aria-label={`Locate ${lane.label}`}
                      >
                        <ArrowRight size={10} strokeWidth={2.2} />
                      </button>
                    )}
                    <span className="sidebar-lane-count">{lane.itemCount}</span>
                  </div>
                </div>

                {showBadge && lane.kind === 'tva' && (
                  <span className="zone-badge tva">Outside Time</span>
                )}
                {showBadge && lane.kind === 'void' && (
                  <span className="zone-badge void">End of Time</span>
                )}
                {showSubtitle && <span className="sidebar-lane-sub">{subtitle}</span>}

                {showLocate && firstX !== null && (
                  <button
                    type="button"
                    className="sidebar-jump-btn"
                    onClick={() => onJumpToX(Math.max(0, firstX - 180))}
                  >
                    <span>Locate</span>
                    <ArrowRight size={9} strokeWidth={2.2} />
                  </button>
                )}
              </div>
            );
          })}
        </aside>

        {/* ── Scrollable Main Horizontal Stage ── */}
        <div
          className="timeline-stage"
          style={{ width: `${layout.canvasWidth}px`, height: `${layout.totalHeight}px` }}
        >
          {/* Top Year / Era Milestone Ruler + Subtle Saga/Phase Bands */}
          <div className="timeline-ruler" style={{ height: `${RULER_HEIGHT}px` }}>
            {layout.sagaBands.map((band) => {
              const width = Math.max(0, band.xEnd - band.xStart);
              return (
                <div
                  key={band.key}
                  className={`saga-band-strip is-${band.kind}`}
                  style={{ left: `${band.xStart}px`, width: `${width}px` }}
                  title={band.label}
                >
                  {width >= 96 && <span className="saga-band-label">{band.label}</span>}
                </div>
              );
            })}
            {layout.rulerTicks.map((tick) => (
              <div
                key={tick.key}
                className={`ruler-tick ${tick.isMajor ? 'is-major' : ''}`}
                style={{ left: `${tick.x}px` }}
              >
                <span className="ruler-tick-label">{tick.label}</span>
                <span className="ruler-tick-mark" />
              </div>
            ))}
          </div>

          {/* Subtle vertical grid hairlines for major years */}
          {layout.rulerTicks
            .filter((t) => t.isMajor)
            .map((tick) => (
              <div
                key={`grid-${tick.key}`}
                className="grid-hairline"
                style={{
                  left: `${tick.x}px`,
                  top: `${RULER_HEIGHT}px`,
                  height: `${layout.totalHeight - RULER_HEIGHT}px`,
                }}
              />
            ))}

          {/* Separate TVA Box, Separate The Void Box, and Earth Rail Bands */}
          {layout.lanes.map((lane) => (
            <div
              key={`band-${lane.id}`}
              className={`lane-band ${
                lane.kind === 'tva'
                  ? 'is-tva'
                  : lane.kind === 'void'
                    ? 'is-void'
                    : lane.isPrimaryTrunk
                      ? 'is-earth-trunk'
                      : 'is-earth'
              }`}
              style={{ top: `${lane.yTop}px`, height: `${lane.height}px` }}
            >
              {lane.kind === 'tva' && lane.height >= 44 && (
                <span className="lane-watermark-label tva">TVA · Outside Time</span>
              )}
              {lane.kind === 'void' && lane.height >= 44 && (
                <span className="lane-watermark-label void">The Void · End of Time</span>
              )}
            </div>
          ))}

          {/* Crisp Earth Rail Centerlines */}
          {layout.lanes
            .filter((l) => l.kind === 'earth')
            .map((lane) => (
              <div
                key={`rail-${lane.id}`}
                className={`lane-rail-line ${lane.isPrimaryTrunk ? 'is-trunk' : 'is-secondary'}`}
                style={{ top: `${lane.yCenter}px` }}
              />
            ))}

          {/* Pure SVG Travel Arcs Layer — Strictly BEHIND Poster Cards */}
          <TravelArcsLayer
            width={layout.canvasWidth}
            height={layout.totalHeight}
            arcs={layout.arcs}
            focusedMediaId={focusedMediaId}
            highlightedEventIds={highlightedEventIds}
            hasFocus={hasFocus}
            isOverview={layout.isOverview}
            overviewBoldLines={overviewBoldLines}
            overviewBoldPrereqs={overviewBoldPrereqs}
            journeyPath={journeyPath}
          />

          {/* Poster Cards Layer */}
          <div className="node-layer">
            {layout.primaryNodes.map((node) => {
              const media = mediaById.get(node.mediaId);
              if (!media) return null;
              const top = node.y - layout.cardHeight / 2;
              const isSelected = selectedMediaId === media.id;
              const isFilteredOut = hasSearchOrFilter && !matchedMediaIds.has(media.id);
              const isDimmed = Boolean(
                hasFocus && focusedMediaIds && !focusedMediaIds.has(media.id) && !isSelected,
              );
              const placement = overviewLabelPlacements.get(media.id);

              return (
                <PosterCard
                  key={`node-${node.mediaId}`}
                  media={media}
                  x={node.x}
                  top={top}
                  width={layout.cardWidth}
                  height={layout.cardHeight}
                  mode={layout.cardMode}
                  isTva={node.laneId === 'tva'}
                  isSelected={isSelected}
                  isPulsing={pulseMediaId === media.id}
                  isDimmed={isDimmed}
                  isFilteredOut={isFilteredOut}
                  isWatched={watchedSet?.has(media.id) ?? false}
                  isSpoilerHidden={spoilerHiddenIds?.has(media.id) ?? false}
                  onToggleWatched={onToggleWatched}
                  overviewLabel={placement?.label}
                  overviewLabelRow={placement?.row ?? null}
                  onSelect={onSelectMedia}
                  onHover={onHoverMedia}
                />
              );
            })}

            {layout.voidNodes.map((node) => {
              const media = mediaById.get(node.mediaId);
              if (!media) return null;
              const top = node.y - layout.voidCardHeight / 2;
              const isSelected = selectedMediaId === media.id;
              const isFilteredOut = hasSearchOrFilter && !matchedMediaIds.has(media.id);
              const isDimmed = Boolean(
                hasFocus && focusedMediaIds && !focusedMediaIds.has(media.id) && !isSelected,
              );

              return (
                <PosterCard
                  key={`void-${node.mediaId}`}
                  media={media}
                  x={node.x}
                  top={top}
                  width={layout.voidCardWidth}
                  height={layout.voidCardHeight}
                  mode={layout.cardMode}
                  isVoid
                  isSelected={isSelected}
                  isPulsing={pulseMediaId === media.id}
                  isDimmed={isDimmed}
                  isFilteredOut={isFilteredOut}
                  isWatched={watchedSet?.has(media.id) ?? false}
                  isSpoilerHidden={spoilerHiddenIds?.has(media.id) ?? false}
                  onToggleWatched={onToggleWatched}
                  onSelect={onSelectMedia}
                  onHover={onHoverMedia}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Instant crisp floating poster preview tooltip in Fit All overview mode */}
      {hoveredOverviewMedia && pointerPos && (
        <OverviewTooltip media={hoveredOverviewMedia} x={pointerPos.x} y={pointerPos.y} />
      )}
    </div>
  );
}

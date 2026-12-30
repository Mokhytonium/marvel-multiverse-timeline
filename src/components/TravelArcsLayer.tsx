import type { ArcLayout } from '../lib/timelineLayout';

interface TravelArcsLayerProps {
  width: number;
  height: number;
  arcs: ArcLayout[];
  focusedMediaId: string | null;
  highlightedEventIds: Set<string> | null;
  hasFocus: boolean;
  isOverview?: boolean;
  overviewBoldLines?: boolean;
  overviewBoldPrereqs?: boolean;
  journeyPath?: string | null;
}

const STROKE_COLORS: Record<ArcLayout['kind'], string> = {
  multiverse: '#2563EB',
  time: '#D97706',
  both: '#2563EB',
  post_credits: '#7C3AED',
  prerequisite: '#059669',
};

export function TravelArcsLayer({
  width,
  height,
  arcs,
  focusedMediaId,
  highlightedEventIds,
  hasFocus,
  isOverview = false,
  overviewBoldLines = false,
  overviewBoldPrereqs = false,
  journeyPath = null,
}: TravelArcsLayerProps) {
  // Collect matched stub arcs and deduplicate/stack their pill labels vertically so they NEVER overlap!
  const matchedStubs = arcs.filter((arc) => {
    if (arc.routeType !== 'stub' || !arc.targetLabel) return false;
    return highlightedEventIds
      ? highlightedEventIds.has(arc.event.event_id)
      : focusedMediaId
        ? arc.event.media_id === focusedMediaId
        : false;
  });

  const uniqueStubsByMedia = new Map<string, { label: string; color: string; x: number; y: number }[]>();
  const seenLabels = new Set<string>();
  for (const stub of matchedStubs) {
    const key = `${stub.event.media_id}:${stub.targetLabel}`;
    if (seenLabels.has(key)) continue;
    seenLabels.add(key);
    const list = uniqueStubsByMedia.get(stub.event.media_id) ?? [];
    list.push({
      label: stub.targetLabel!,
      color: STROKE_COLORS[stub.kind],
      x: stub.x1 + 14,
      y: stub.y1 - 24,
    });
    uniqueStubsByMedia.set(stub.event.media_id, list);
  }

  return (
    <svg
      className="travel-arcs-svg"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
    >
      <defs>
        <marker
          id="arrow-multiverse"
          viewBox="0 0 8 8"
          refX="6.5"
          refY="4"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M1 1.5L6.5 4L1 6.5z" fill="#2563EB" />
        </marker>
        <marker
          id="arrow-time"
          viewBox="0 0 8 8"
          refX="6.5"
          refY="4"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M1 1.5L6.5 4L1 6.5z" fill="#D97706" />
        </marker>
        <marker
          id="arrow-post"
          viewBox="0 0 8 8"
          refX="6.5"
          refY="4"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M1 1.5L6.5 4L1 6.5z" fill="#7C3AED" />
        </marker>
        <marker
          id="arrow-prereq"
          viewBox="0 0 8 8"
          refX="6.5"
          refY="4"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M1 1.5L6.5 4L1 6.5z" fill="#059669" />
        </marker>
      </defs>

      {arcs.map((arc) => {
        const isPrereq = arc.kind === 'prerequisite';
        const isMatched = highlightedEventIds
          ? highlightedEventIds.has(arc.event.event_id)
          : focusedMediaId
            ? isPrereq
              ? arc.event.event_id.startsWith(`prereq:${focusedMediaId}:`)
              : arc.event.media_id === focusedMediaId
            : false;

        // Stub arcs stay hidden at rest. Prerequisite arcs stay hidden unless focused OR explicitly bolded in Fit All mode!
        const forceShowPrereq = isPrereq && isOverview && overviewBoldLines && overviewBoldPrereqs;
        if ((arc.routeType === 'stub' || isPrereq) && !isMatched && !forceShowPrereq) {
          return null;
        }

        const restingOpacity = forceShowPrereq
          ? 0.58
          : isOverview && overviewBoldLines
            ? 0.72
            : 0.14;
        const opacity = hasFocus ? (isMatched ? 0.96 : 0.04) : restingOpacity;
        const strokeWidth = isMatched
          ? arc.kind === 'both'
            ? 2.9
            : isPrereq
              ? 2.1
              : 2.35
          : forceShowPrereq
            ? 1.35
            : isOverview && overviewBoldLines
              ? arc.kind === 'both'
                ? 2.1
                : 1.65
              : arc.kind === 'both'
                ? 1.8
                : 1.25;
        const stroke = STROKE_COLORS[arc.kind];

        const dashArray =
          arc.kind === 'time'
            ? '6 4'
            : arc.kind === 'post_credits'
              ? '2.5 4'
              : isPrereq
                ? '3 3'
                : undefined;

        const markerEnd =
          isMatched
            ? arc.kind === 'time'
              ? 'url(#arrow-time)'
              : arc.kind === 'post_credits'
                ? 'url(#arrow-post)'
                : isPrereq
                  ? 'url(#arrow-prereq)'
                  : 'url(#arrow-multiverse)'
            : undefined;

        const pathLen = Math.hypot(arc.x2 - arc.x1, arc.y2 - arc.y1);
        const animDur = `${Math.max(1.3, Math.min(3.4, pathLen / 340 + 1.0)).toFixed(2)}s`;

        return (
          <g key={arc.event.event_id} style={{ opacity }}>
            <path
              className={`arc-path ${isMatched ? 'is-matched-arc' : ''}`}
              d={arc.pathD}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeDasharray={dashArray}
              markerEnd={markerEnd}
            />
            {arc.kind === 'both' && (
              <path
                className={`arc-path ${isMatched ? 'is-flow-dash' : ''}`}
                d={arc.pathD}
                stroke="#D97706"
                strokeWidth={isMatched ? 1.45 : 0.85}
                strokeDasharray="5 5"
              />
            )}
            {isMatched && arc.routeType !== 'stub' && (
              <circle r={3.2} fill={stroke} stroke="var(--bg)" strokeWidth={1.3}>
                <animateMotion dur={animDur} repeatCount="indefinite" path={arc.pathD} />
              </circle>
            )}
            {isMatched && arc.kind === 'multiverse' && arc.routeType !== 'stub' && (
              <path
                className="arc-path is-flow-dash"
                d={arc.pathD}
                stroke="#FFFFFF"
                strokeOpacity={0.55}
                strokeWidth={1.25}
                strokeDasharray="6 14"
              />
            )}
            {arc.routeType === 'rail' && (
              <circle
                cx={arc.x2}
                cy={arc.y2}
                r={isMatched ? 4.2 : 2.8}
                fill="var(--bg)"
                stroke={stroke}
                strokeWidth={isMatched ? 1.8 : 1.2}
              />
            )}
            {isMatched && arc.routeType !== 'stub' && (
              <circle
                cx={arc.x1}
                cy={arc.y1}
                r={3.2}
                fill="var(--bg)"
                stroke={stroke}
                strokeWidth={1.6}
              />
            )}
          </g>
        );
      })}

      {/* Character Journey Path (Catmull-Rom → Cubic Bézier spline) */}
      {journeyPath && (
        <g className="character-journey-layer">
          <path
            d={journeyPath}
            fill="none"
            stroke="#EC4899"
            strokeWidth={isOverview ? 2 : 3}
            strokeLinecap="round"
            strokeOpacity={0.28}
          />
          <path
            d={journeyPath}
            fill="none"
            stroke="#EC4899"
            strokeWidth={isOverview ? 1.5 : 2.2}
            strokeDasharray="6 5"
            strokeLinecap="round"
            strokeOpacity={0.92}
            className="journey-path-animated"
          />
        </g>
      )}

      {/* Clean, deduplicated, vertically stacked SVG pill badges for off-map destinations (ZERO overlap!) */}
      {[...uniqueStubsByMedia.entries()].map(([mediaId, pills]) => (
        <g key={`stub-pills-${mediaId}`}>
          {pills.map((pill, idx) => {
            const py = Math.max(46, pill.y - idx * 20);
            const approxW = Math.max(76, pill.label.length * 6.3 + 22);
            return (
              <g key={`${mediaId}-${pill.label}`} transform={`translate(${pill.x}, ${py})`}>
                <rect
                  x={0}
                  y={-10}
                  width={approxW}
                  height={17}
                  rx={8.5}
                  fill="var(--bg)"
                  stroke={pill.color}
                  strokeWidth={1}
                />
                <text
                  x={8}
                  y={2}
                  fontSize="9.5"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                  fill={pill.color}
                >
                  → {pill.label}
                </text>
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

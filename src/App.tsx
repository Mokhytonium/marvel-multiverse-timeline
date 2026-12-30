import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  charactersByMedia,
  eventsByCharacter,
  eventsByMedia,
  mediaByCharacter,
  mediaById,
  mediaRows,
  prereqsByMedia,
  travelEventRows,
} from './data/loadData';
import { CORE_EARTH_RAILS, SAGA_LABELS, TYPE_LABELS, formatEarth, formatShortTitle } from './lib/format';
import { catmullRomToBezierPath } from './lib/splines';
import { SIDEBAR_WIDTH, computeTimelineLayout, getAllMinorEarthIds } from './lib/timelineLayout';
import { readInitialUrlState, syncUrlParams } from './lib/urlState';
import { computeProgressStats } from './lib/watchGraph';
import { countActiveFilters, useTimelineStore } from './store';
import { CommandPalette } from './components/CommandPalette';
import { ConnectionFocusMap } from './components/ConnectionFocusMap';
import { ConnectionNavigator, type ConnectionJumpItem } from './components/ConnectionNavigator';
import { CornerLegend } from './components/CornerLegend';
import { DetailDrawer } from './components/DetailDrawer';
import { EraJumpStrip } from './components/EraJumpStrip';
import { MobileTimelineList } from './components/MobileTimelineList';
import { ProgressDashboard } from './components/ProgressDashboard';
import { SearchStepper } from './components/SearchStepper';
import { ShareCardModal } from './components/ShareCardModal';
import { StoryTourOverlay } from './components/StoryTourOverlay';
import { TimelineCanvas } from './components/TimelineCanvas';
import { TopBar } from './components/TopBar';
import { WatchlistView } from './components/WatchlistView';

const CORE_EARTH_SET = new Set<string>(CORE_EARTH_RAILS);

export default function App() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const prevMatchKeyRef = useRef('|');

  const [activeEraId, setActiveEraId] = useState<string | null>('1940s');
  const [pulseMediaId, setPulseMediaId] = useState<string | null>(null);
  const [focusMapMediaId, setFocusMapMediaId] = useState<string | null>(null);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [stepperIndex, setStepperIndex] = useState(0);
  const [scrollState, setScrollState] = useState<{ left: number; width: number }>({
    left: 0,
    width: 1200,
  });
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: Math.max(420, window.innerHeight - 82) }
      : { w: 1440, h: 760 },
  );

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientHeight > 0 && el.clientWidth > 0) {
        setViewportSize({ w: el.clientWidth, h: el.clientHeight });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  const {
    activeView,
    setActiveView,
    searchQuery,
    setSearchQuery,
    filters,
    showMinorEarths,
    setShowMinorEarths,
    isOverviewMode,
    overviewBoldLines,
    overviewBoldPrereqs,
    selectedMediaId,
    setSelectedMediaId,
    hoveredMediaId,
    setHoveredMediaId,
    activeCharacter,
    setActiveCharacter,
    watchedIds,
    toggleWatched,
    importWatched,
    orderMode,
    setOrderMode,
    theme,
    setTheme,
    spoilerCutoffId,
    setSpoilerCutoffId,
    isProgressOpen,
    setProgressOpen,
    isShareModalOpen,
    setShareModalOpen,
    isTourActive,
    setTourActive,
  } = useTimelineStore();

  const orderedMediaIds = useMemo(
    () => [...mediaRows].sort((a, b) => a.chronological_order - b.chronological_order).map((m) => m.id),
    [],
  );

  // Hydrate initial state from URL query params (?w=, ?media=, ?char=, ?focus=, ?order=, ?theme=, ?spoiler=)
  useEffect(() => {
    const initialUrl = readInitialUrlState(orderedMediaIds);
    if (initialUrl.watchedIds && initialUrl.watchedIds.size > 0) {
      importWatched([...initialUrl.watchedIds]);
    }
    if (initialUrl.order) setOrderMode(initialUrl.order);
    if (initialUrl.theme) setTheme(initialUrl.theme);
    if (initialUrl.spoilerId && mediaById.has(initialUrl.spoilerId)) {
      setSpoilerCutoffId(initialUrl.spoilerId);
    }
    if (initialUrl.char) setActiveCharacter(initialUrl.char);
    if (initialUrl.focusId && mediaById.has(initialUrl.focusId)) {
      setFocusMapMediaId(initialUrl.focusId);
    } else if (initialUrl.mediaId && mediaById.has(initialUrl.mediaId)) {
      setSelectedMediaId(initialUrl.mediaId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply light/dark theme attribute to root HTML element
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Keep shareable deep-link params in sync with current view state
  useEffect(() => {
    syncUrlParams({
      media: selectedMediaId,
      focus: focusMapMediaId,
      char: activeCharacter,
      order: orderMode === 'release' ? 'release' : null,
      spoiler: spoilerCutoffId,
    });
  }, [selectedMediaId, focusMapMediaId, activeCharacter, orderMode, spoilerCutoffId]);

  const watchedSet = useMemo(() => new Set(watchedIds), [watchedIds]);
  const progressStats = useMemo(
    () =>
      computeProgressStats(watchedSet, mediaRows, {
        saga: SAGA_LABELS,
        type: TYPE_LABELS,
        earth: formatEarth,
      }),
    [watchedSet],
  );

  const spoilerHiddenIds = useMemo(() => {
    const hidden = new Set<string>();
    if (!spoilerCutoffId) return hidden;
    const cutoff = mediaById.get(spoilerCutoffId);
    if (!cutoff) return hidden;
    for (const m of mediaRows) {
      const isAfter =
        orderMode === 'release'
          ? m.release_year > cutoff.release_year ||
            (m.release_year === cutoff.release_year && m.chronological_order > cutoff.chronological_order)
          : m.chronological_order > cutoff.chronological_order;
      if (isAfter) hidden.add(m.id);
    }
    return hidden;
  }, [spoilerCutoffId, orderMode]);

  const isMobileView = viewportSize.w < 768;

  // Global keyboard shortcuts:
  // - Ctrl/Cmd + K or "/" opens Quick-Search Command Palette
  // - Esc cleanly exits the top-most active layer (Palette -> Focus Map -> Drawer -> Search/Character focus)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((v) => !v);
      } else if (e.key === '/' && !isTyping && !isPaletteOpen) {
        e.preventDefault();
        setIsPaletteOpen(true);
      } else if (e.key === 'Escape' && !isPaletteOpen && !focusMapMediaId && !selectedMediaId) {
        if (searchQuery || activeCharacter) {
          e.preventDefault();
          setSearchQuery('');
          setActiveCharacter(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPaletteOpen, focusMapMediaId, selectedMediaId, searchQuery, activeCharacter, setSearchQuery, setActiveCharacter]);

  const minorEarthIds = useMemo(() => getAllMinorEarthIds(mediaRows), []);

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const activeFilterCount = countActiveFilters(filters);
  const hasSearchOrFilter = trimmedQuery.length > 0 || activeFilterCount > 0;

  // Match titles, Earths, ALL characters from marvel_characters.csv, and travel event travelers
  const matchedMediaIds = useMemo(() => {
    const set = new Set<string>();
    for (const m of mediaRows) {
      if (filters.saga !== 'all' && m.saga !== filters.saga) continue;
      if (filters.phase !== 'all') {
        const p = m.phase || 'unphased';
        if (p !== filters.phase) continue;
      }
      if (filters.type !== 'all' && m.type !== filters.type) continue;
      if (filters.studio !== 'all' && m.studio !== filters.studio) continue;
      if (filters.canon_status !== 'all' && m.canon_status !== filters.canon_status) continue;
      if (filters.travel_type !== 'all') {
        const evs = eventsByMedia.get(m.id) ?? [];
        if (filters.travel_type === 'multiverse' && !m.has_multiverse_travel) continue;
        if (filters.travel_type === 'time' && !m.has_time_travel) continue;
        if (filters.travel_type === 'post_credits' && !evs.some((e) => e.is_post_credits)) continue;
        if (filters.travel_type === 'none' && evs.length > 0) continue;
      }
      if (trimmedQuery) {
        const titleHit = m.title.toLowerCase().includes(trimmedQuery);
        const earthHit = m.primary_earth.toLowerCase().includes(trimmedQuery);
        const chars = charactersByMedia.get(m.id) ?? [];
        const charHit = chars.some((c) => c.toLowerCase().includes(trimmedQuery));
        const evs = eventsByMedia.get(m.id) ?? [];
        const travelerHit = evs.some((ev) =>
          ev.travelers.some((t) => t.toLowerCase().includes(trimmedQuery)),
        );
        if (!titleHit && !earthHit && !charHit && !travelerHit) continue;
      }
      set.add(m.id);
    }
    return set;
  }, [filters, trimmedQuery]);

  const activeCharacterEvents = useMemo(() => {
    if (!activeCharacter) return [];
    return eventsByCharacter.get(activeCharacter) ?? [];
  }, [activeCharacter]);

  const highlightedEventIds = useMemo(() => {
    if (activeCharacter && activeCharacterEvents.length > 0) {
      return new Set(activeCharacterEvents.map((e) => e.event_id));
    }
    return null;
  }, [activeCharacter, activeCharacterEvents]);

  const focusedMediaIds = useMemo(() => {
    if (activeCharacter) {
      const charMedia = mediaByCharacter.get(activeCharacter);
      if (charMedia && charMedia.length > 0) return new Set(charMedia);
      if (activeCharacterEvents.length > 0) {
        return new Set(activeCharacterEvents.map((e) => e.media_id));
      }
    }
    const targetId = hoveredMediaId ?? selectedMediaId;
    if (!targetId) return null;
    return new Set<string>([targetId]);
  }, [activeCharacter, activeCharacterEvents, hoveredMediaId, selectedMediaId]);

  const forcedVisibleEarths = useMemo(() => {
    const forced = new Set<string>();
    if (selectedMediaId) {
      const m = mediaById.get(selectedMediaId);
      if (m && m.primary_earth !== 'tva' && m.primary_earth !== 'void' && !CORE_EARTH_SET.has(m.primary_earth)) {
        forced.add(m.primary_earth);
      }
    }
    if (activeCharacter) {
      const ids = mediaByCharacter.get(activeCharacter) ?? activeCharacterEvents.map((e) => e.media_id);
      for (const id of ids) {
        const m = mediaById.get(id);
        if (m && m.primary_earth !== 'tva' && m.primary_earth !== 'void' && !CORE_EARTH_SET.has(m.primary_earth)) {
          forced.add(m.primary_earth);
        }
      }
    }
    return forced;
  }, [selectedMediaId, activeCharacter, activeCharacterEvents]);

  const overviewStageWidth = isOverviewMode
    ? Math.max(400, viewportSize.w - SIDEBAR_WIDTH)
    : null;

  useEffect(() => {
    if (isOverviewMode && viewportRef.current) {
      viewportRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  }, [isOverviewMode]);

  const layout = useMemo(
    () =>
      computeTimelineLayout(
        mediaRows,
        travelEventRows,
        showMinorEarths,
        viewportSize.h,
        forcedVisibleEarths,
        overviewStageWidth,
        orderMode,
      ),
    [showMinorEarths, viewportSize.h, forcedVisibleEarths, overviewStageWidth, orderMode],
  );

  // Smooth Catmull-Rom → Cubic Bézier spline connecting all appearances of activeCharacter
  const characterJourneyPath = useMemo(() => {
    if (!activeCharacter) return null;
    const charIds = mediaByCharacter.get(activeCharacter) ?? [];
    if (charIds.length < 2) return null;
    const pts = charIds
      .map((id) => layout.primaryNodeById.get(id))
      .filter((n): n is NonNullable<typeof n> => Boolean(n))
      .sort((a, b) => a.x - b.x)
      .map((n) => ({ x: n.x, y: n.y }));
    if (pts.length < 2) return null;
    return catmullRomToBezierPath(pts);
  }, [activeCharacter, layout]);

  const smoothScrollTo = useCallback((left: number) => {
    const el = viewportRef.current;
    if (!el) return;
    el.scrollTo({
      left: Math.max(0, left),
      behavior: 'smooth',
    });
  }, []);

  const triggerPulse = useCallback((mediaId: string | null) => {
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    setPulseMediaId(mediaId);
    if (mediaId) {
      pulseTimerRef.current = window.setTimeout(() => {
        setPulseMediaId(null);
      }, 1700);
    }
  }, []);

  // Telegram-style ordered search stepper matches (chronological order)
  const stepperMatches = useMemo(() => {
    if (!trimmedQuery && !activeCharacter) return [];
    if (activeCharacter) {
      const charIds = mediaByCharacter.get(activeCharacter);
      if (charIds && charIds.length > 0) return charIds;
    }
    return mediaRows
      .filter((m) => matchedMediaIds.has(m.id))
      .sort((a, b) => a.chronological_order - b.chronological_order)
      .map((m) => m.id);
  }, [trimmedQuery, activeCharacter, matchedMediaIds]);

  const glideToMatchAt = useCallback(
    (index: number, list: string[]) => {
      if (list.length === 0) return;
      const safeIdx = ((index % list.length) + list.length) % list.length;
      setStepperIndex(safeIdx);
      const targetId = list[safeIdx];
      const media = mediaById.get(targetId);
      if (!media) return;
      if (
        !showMinorEarths &&
        media.primary_earth !== 'tva' &&
        media.primary_earth !== 'void' &&
        !CORE_EARTH_SET.has(media.primary_earth)
      ) {
        setShowMinorEarths(true);
      }
      requestAnimationFrame(() => {
        const node = layout.primaryNodeById.get(targetId);
        const el = viewportRef.current;
        if (node && el && !isOverviewMode) {
          const left = node.x - (el.clientWidth - SIDEBAR_WIDTH) / 2 - 40;
          smoothScrollTo(left);
        }
        triggerPulse(targetId);
      });
    },
    [layout, showMinorEarths, isOverviewMode, setShowMinorEarths, smoothScrollTo, triggerPulse],
  );

  // Auto-glide smoothly to the first match whenever the query or selected character changes
  useEffect(() => {
    const key = `${activeCharacter ?? ''}|${trimmedQuery}`;
    if (key === '|') {
      prevMatchKeyRef.current = '|';
      return;
    }
    if (key !== prevMatchKeyRef.current && stepperMatches.length > 0) {
      prevMatchKeyRef.current = key;
      glideToMatchAt(0, stepperMatches);
    }
  }, [activeCharacter, trimmedQuery, stepperMatches, glideToMatchAt]);

  const handleJumpEra = useCallback(
    (eraId: string) => {
      setActiveEraId(eraId);
      const x = layout.eraPositions.get(eraId);
      if (x !== undefined) smoothScrollTo(x);
    },
    [layout, smoothScrollTo],
  );

  const handleJumpToMedia = useCallback(
    (mediaId: string) => {
      const media = mediaById.get(mediaId);
      if (!media) return;
      if (
        !showMinorEarths &&
        media.primary_earth !== 'tva' &&
        media.primary_earth !== 'void' &&
        !CORE_EARTH_SET.has(media.primary_earth)
      ) {
        setShowMinorEarths(true);
      }
      setSelectedMediaId(mediaId);
      requestAnimationFrame(() => {
        const node = layout.primaryNodeById.get(mediaId);
        const el = viewportRef.current;
        if (node && el) {
          const targetLeft = node.x - el.clientWidth / 2 + 120;
          smoothScrollTo(targetLeft);
        }
        triggerPulse(mediaId);
      });
    },
    [layout, showMinorEarths, setShowMinorEarths, setSelectedMediaId, smoothScrollTo, triggerPulse],
  );

  const handleJumpToEarth = useCallback(
    (earthId: string) => {
      if (
        !showMinorEarths &&
        earthId !== 'tva' &&
        earthId !== 'void' &&
        !CORE_EARTH_SET.has(earthId) &&
        minorEarthIds.includes(earthId)
      ) {
        setShowMinorEarths(true);
      }
      requestAnimationFrame(() => {
        const lane = layout.laneById.get(earthId);
        const el = viewportRef.current;
        if (lane && el) {
          const firstNode =
            earthId === 'tva'
              ? layout.tvaNodes[0]
              : earthId === 'void'
                ? layout.voidNodes[0]
                : layout.primaryNodes.find((n) => n.laneId === earthId);
          const targetLeft = firstNode ? firstNode.x - 180 : el.scrollLeft;
          smoothScrollTo(targetLeft);
        }
      });
    },
    [layout, minorEarthIds, showMinorEarths, setShowMinorEarths, smoothScrollTo],
  );

  const handleSelectCard = useCallback(
    (mediaId: string) => {
      const evs = eventsByMedia.get(mediaId) ?? [];
      const pr = prereqsByMedia.get(mediaId);
      if (evs.length > 0 || (pr && pr.prereq_count > 0)) {
        setFocusMapMediaId(mediaId);
        setSelectedMediaId(null);
      } else {
        setFocusMapMediaId(null);
        setSelectedMediaId(mediaId);
      }
    },
    [setSelectedMediaId],
  );

  const selectedConnectionNav = useMemo(() => {
    if (!selectedMediaId) return null;
    const selectedMedia = mediaById.get(selectedMediaId);
    const selectedNode = layout.primaryNodeById.get(selectedMediaId);
    if (!selectedMedia || !selectedNode) return null;

    const viewLeft = scrollState.left + SIDEBAR_WIDTH;
    const viewRight = scrollState.left + scrollState.width - 40;
    const selectedInView = selectedNode.x >= viewLeft && selectedNode.x <= viewRight;

    const seen = new Set<string>();
    const items: ConnectionJumpItem[] = [];

    for (const arc of layout.arcs) {
      if (arc.event.media_id !== selectedMediaId) continue;
      if (arc.routeType === 'stub') {
        const label = arc.targetLabel ?? formatEarth(arc.destLane);
        const key = `stub:${label}`;
        if (seen.has(key)) continue;
        seen.add(key);
        items.push({
          key,
          mediaId: null,
          label,
          x: selectedNode.x,
          kind: arc.kind,
          direction: 'in-view',
          isOffMap: true,
        });
        continue;
      }

      const dist1 = Math.abs(arc.x1 - selectedNode.x) + Math.abs(arc.y1 - selectedNode.y);
      const dist2 = Math.abs(arc.x2 - selectedNode.x) + Math.abs(arc.y2 - selectedNode.y);
      const targetX = dist1 <= dist2 ? arc.x2 : arc.x1;
      const targetY = dist1 <= dist2 ? arc.y2 : arc.y1;

      let targetMediaId: string | null = null;
      let targetLabel = formatEarth(dist1 <= dist2 ? arc.destLane : arc.originLane);
      let bestD = 32;
      for (const n of layout.primaryNodes) {
        if (n.mediaId === selectedMediaId) continue;
        const d = Math.hypot(n.x - targetX, n.y - targetY);
        if (d < bestD) {
          bestD = d;
          targetMediaId = n.mediaId;
        }
      }
      if (targetMediaId) {
        const tm = mediaById.get(targetMediaId);
        if (tm) targetLabel = formatShortTitle(tm.title);
      }

      const key = `${targetMediaId ?? targetLabel}:${Math.round(targetX)}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const direction: ConnectionJumpItem['direction'] =
        targetX < viewLeft ? 'left' : targetX > viewRight ? 'right' : 'in-view';

      items.push({
        key,
        mediaId: targetMediaId,
        label: targetLabel,
        x: targetX,
        kind: arc.kind,
        direction,
        isOffMap: false,
      });
    }

    return {
      selectedTitle: selectedMedia.title,
      selectedX: selectedNode.x,
      selectedInView,
      items,
    };
  }, [selectedMediaId, layout, scrollState]);

  const handleGlideTo = useCallback(
    (targetX: number, mediaId: string | null) => {
      const el = viewportRef.current;
      if (!el) return;
      const left = targetX - (el.clientWidth - SIDEBAR_WIDTH) / 2 - 40;
      smoothScrollTo(left);
      if (mediaId) triggerPulse(mediaId);
    },
    [smoothScrollTo, triggerPulse],
  );

  const enrichedFocusedMediaIds = useMemo(() => {
    if (!focusedMediaIds) return null;
    const ids = new Set(focusedMediaIds);
    const activeId = hoveredMediaId ?? selectedMediaId;
    if (!activeCharacter && activeId) {
      const activeNode = layout.primaryNodeById.get(activeId);
      if (activeNode) {
        for (const arc of layout.arcs) {
          if (arc.event.media_id !== activeId || arc.routeType === 'stub') continue;
          for (const n of layout.primaryNodes) {
            if (Math.hypot(n.x - arc.x1, n.y - arc.y1) < 28 || Math.hypot(n.x - arc.x2, n.y - arc.y2) < 28) {
              ids.add(n.mediaId);
            }
          }
        }
      }
    }
    return ids;
  }, [focusedMediaIds, hoveredMediaId, selectedMediaId, activeCharacter, layout]);

  const currentStepperIdx = stepperMatches.length > 0 ? Math.min(stepperIndex, stepperMatches.length - 1) : 0;
  const activeStepperMediaId = stepperMatches.length > 0 ? stepperMatches[currentStepperIdx] : null;

  // Global Enter / Shift+Enter and Left/Right arrows step cleanly through search matches
  useEffect(() => {
    if (stepperMatches.length === 0 || focusMapMediaId || isPaletteOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inForm =
        target?.tagName === 'BUTTON' ||
        target?.tagName === 'SELECT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'INPUT';
      if (inForm) return;
      if (e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        glideToMatchAt(currentStepperIdx + (e.shiftKey && e.key === 'Enter' ? -1 : 1), stepperMatches);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        glideToMatchAt(currentStepperIdx - 1, stepperMatches);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stepperMatches, currentStepperIdx, focusMapMediaId, isPaletteOpen, glideToMatchAt]);

  return (
    <div className="app-shell">
      <TopBar
        totalMedia={mediaRows.length}
        totalEvents={travelEventRows.length}
        minorEarthCount={minorEarthIds.length}
        watchedCount={progressStats.watchedCount}
        watchedPct={progressStats.pct}
        onSearchStep={(delta) => glideToMatchAt(currentStepperIdx + delta, stepperMatches)}
      />

      {activeView === 'watchlist' ? (
        <WatchlistView
          stats={progressStats}
          orderedMediaIds={orderedMediaIds}
          spoilerHiddenIds={spoilerHiddenIds}
          onOpenDetails={(id) => setSelectedMediaId(id)}
          onJumpToTimeline={(id) => {
            setActiveView('timeline');
            requestAnimationFrame(() => handleJumpToMedia(id));
          }}
          onOpenShare={() => setShareModalOpen(true)}
          onOpenPlanner={() => setProgressOpen(true)}
        />
      ) : (
        <>
          {!isMobileView && (
            <EraJumpStrip
              activeEraId={activeEraId}
              onJumpEra={handleJumpEra}
              matchCount={matchedMediaIds.size}
              totalCount={mediaRows.length}
              hasActiveQuery={hasSearchOrFilter}
              activeCharacterEventCount={activeCharacterEvents.length}
            />
          )}

          {isMobileView ? (
            <MobileTimelineList
              mediaRows={mediaRows}
              matchedMediaIds={matchedMediaIds}
              spoilerHiddenIds={spoilerHiddenIds}
              stats={progressStats}
              onSelectMedia={handleSelectCard}
              onOpenProgress={() => setProgressOpen(true)}
              onOpenShare={() => setShareModalOpen(true)}
            />
          ) : (
            <TimelineCanvas
              viewportRef={viewportRef}
              layout={layout}
              matchedMediaIds={stepperMatches.length > 0 ? new Set(stepperMatches) : matchedMediaIds}
              hasSearchOrFilter={hasSearchOrFilter || stepperMatches.length > 0}
              selectedMediaId={selectedMediaId ?? activeStepperMediaId}
              pulseMediaId={pulseMediaId}
              hoveredMediaId={hoveredMediaId}
              highlightedEventIds={highlightedEventIds}
              focusedMediaIds={enrichedFocusedMediaIds}
              watchedSet={watchedSet}
              spoilerHiddenIds={spoilerHiddenIds}
              journeyPath={characterJourneyPath}
              onSelectMedia={handleSelectCard}
              onToggleWatched={toggleWatched}
              onHoverMedia={(id) => setHoveredMediaId(id)}
              onJumpToX={(x) => smoothScrollTo(x)}
              onScrollChange={(left, width) => setScrollState({ left, width })}
              overviewBoldLines={overviewBoldLines}
              overviewBoldPrereqs={overviewBoldPrereqs}
            />
          )}
        </>
      )}

      {focusMapMediaId && (
        <ConnectionFocusMap
          mediaId={focusMapMediaId}
          onClose={() => setFocusMapMediaId(null)}
          onSelectMedia={(nextId) => {
            const nextEvs = eventsByMedia.get(nextId) ?? [];
            const nextPr = prereqsByMedia.get(nextId);
            if (nextEvs.length > 0 || (nextPr && nextPr.prereq_count > 0)) {
              setFocusMapMediaId(nextId);
            } else {
              setFocusMapMediaId(null);
              handleJumpToMedia(nextId);
            }
          }}
          onOpenDetails={() => {
            const id = focusMapMediaId;
            setFocusMapMediaId(null);
            setSelectedMediaId(id);
          }}
        />
      )}

      {selectedConnectionNav && !focusMapMediaId && stepperMatches.length === 0 && (
        <ConnectionNavigator
          selectedTitle={selectedConnectionNav.selectedTitle}
          selectedX={selectedConnectionNav.selectedX}
          selectedInView={selectedConnectionNav.selectedInView}
          items={selectedConnectionNav.items}
          onGlideTo={handleGlideTo}
        />
      )}

      {stepperMatches.length > 0 && !focusMapMediaId && (
        <SearchStepper
          label={activeCharacter ?? searchQuery.trim()}
          currentIndex={currentStepperIdx}
          totalCount={stepperMatches.length}
          currentTitle={mediaById.get(stepperMatches[currentStepperIdx])?.title ?? ''}
          onPrev={() => glideToMatchAt(currentStepperIdx - 1, stepperMatches)}
          onNext={() => glideToMatchAt(currentStepperIdx + 1, stepperMatches)}
          onOpenCurrent={() => {
            const id = stepperMatches[currentStepperIdx];
            if (id) handleSelectCard(id);
          }}
          onClose={() => {
            setSearchQuery('');
            setActiveCharacter(null);
          }}
        />
      )}

      {activeView === 'timeline' && <CornerLegend />}

      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        onPickMedia={(id) => handleSelectCard(id)}
        onPickCharacter={(name) => {
          setFocusMapMediaId(null);
          setSelectedMediaId(null);
          setSearchQuery('');
          setActiveCharacter(name);
        }}
      />

      <DetailDrawer
        mediaId={selectedMediaId}
        onClose={() => setSelectedMediaId(null)}
        onJumpToMedia={handleJumpToMedia}
        onJumpToEarth={handleJumpToEarth}
      />

      {isProgressOpen && (
        <ProgressDashboard
          stats={progressStats}
          orderedMediaIds={orderedMediaIds}
          onClose={() => setProgressOpen(false)}
          onJumpToMedia={handleJumpToMedia}
          onOpenShare={() => {
            setProgressOpen(false);
            setShareModalOpen(true);
          }}
        />
      )}

      {isShareModalOpen && (
        <ShareCardModal
          stats={progressStats}
          orderedMediaIds={orderedMediaIds}
          onClose={() => setShareModalOpen(false)}
        />
      )}

      {isTourActive && !isMobileView && (
        <StoryTourOverlay
          onJumpToMedia={(id) => {
            const node = layout.primaryNodeById.get(id);
            const el = viewportRef.current;
            if (node && el && !isOverviewMode) {
              smoothScrollTo(node.x - (el.clientWidth - SIDEBAR_WIDTH) / 2 - 40);
            }
            triggerPulse(id);
          }}
          onOpenDetails={(id) => {
            setTourActive(false);
            handleSelectCard(id);
          }}
          onClose={() => setTourActive(false)}
        />
      )}
    </div>
  );
}

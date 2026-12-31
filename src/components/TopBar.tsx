import { useEffect, useRef } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  HelpCircle,
  LayoutGrid,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  Moon,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { countActiveFilters, useTimelineStore } from '../store';
import { CANON_LABELS, SAGA_LABELS, STUDIO_LABELS, TYPE_LABELS } from '../lib/format';
import type { CanonKey, MediaType, SagaKey, TravelFilter } from '../data/types';
import { NotificationBell } from './NotificationBell';

interface TopBarProps {
  totalMedia: number;
  totalEvents: number;
  minorEarthCount: number;
  watchedCount: number;
  watchedPct: number;
  onSearchStep?: (delta: 1 | -1) => void;
  onOpenMedia?: (mediaId: string) => void;
}

const SAGA_OPTIONS: (SagaKey | 'all')[] = ['all', 'infinity', 'multiverse', 'legacy_fox', 'legacy_sony', 'none'];
const PHASE_OPTIONS = ['all', '1', '2', '3', '4', '5', '6', 'unphased'];
const TYPE_OPTIONS: (MediaType | 'all')[] = ['all', 'movie', 'series', 'special', 'short'];
const STUDIO_OPTIONS = ['all', 'marvel_studios', 'fox', 'sony', 'netflix', 'abc', 'freeform', 'hulu'];
const CANON_OPTIONS: (CanonKey | 'all')[] = ['all', 'mcu_canon', 'canon_debated', 'multiverse_legacy'];
const TRAVEL_OPTIONS: { value: TravelFilter; label: string }[] = [
  { value: 'all', label: 'All stories' },
  { value: 'multiverse', label: 'Multiverse travel' },
  { value: 'time', label: 'Time travel' },
  { value: 'post_credits', label: 'Post-credits jump' },
  { value: 'none', label: 'No travel' },
];

export function TopBar({
  totalMedia,
  totalEvents,
  minorEarthCount,
  watchedCount,
  watchedPct,
  onSearchStep,
  onOpenMedia,
}: TopBarProps) {
  const {
    activeView,
    setActiveView,
    searchQuery,
    setSearchQuery,
    filters,
    setFilter,
    clearFilters,
    showMinorEarths,
    toggleMinorEarths,
    isOverviewMode,
    toggleOverviewMode,
    overviewBoldLines,
    toggleOverviewBoldLines,
    overviewBoldPrereqs,
    toggleOverviewBoldPrereqs,
    isFiltersOpen,
    setFiltersOpen,
    isLegendOpen,
    setLegendOpen,
    orderMode,
    toggleOrderMode,
    theme,
    toggleTheme,
    setProgressOpen,
    isTourActive,
    setTourActive,
    setOnboardingOpen,
    resetAll,
  } = useTimelineStore();

  const filtersRef = useRef<HTMLDivElement>(null);
  const legendRef = useRef<HTMLDivElement>(null);
  const activeFilterCount = countActiveFilters(filters);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (isFiltersOpen && filtersRef.current && !filtersRef.current.contains(target)) {
        setFiltersOpen(false);
      }
      if (isLegendOpen && legendRef.current && !legendRef.current.contains(target)) {
        setLegendOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFiltersOpen) setFiltersOpen(false);
        if (isLegendOpen) setLegendOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isFiltersOpen, isLegendOpen, setFiltersOpen, setLegendOpen]);

  return (
    <header className="topbar">
      <div className="topbar-brand">
        <span className="brand-mark" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M1.5 5h13" stroke="#18181B" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M1.5 11h13" stroke="#CBD5E1" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M4 11C4 5 12 5 12 11" stroke="#2563EB" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="4" cy="11" r="1.5" fill="#2563EB" />
            <circle cx="12" cy="11" r="1.5" fill="#18181B" />
          </svg>
        </span>
        <h1 className="brand-title">Marvel Multiverse</h1>
        <div className="view-switcher" role="tablist" aria-label="Primary view" data-tour="view-switcher">
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'watchlist'}
            className={`view-switch-btn ${activeView === 'watchlist' ? 'is-active' : ''}`}
            onClick={() => setActiveView('watchlist')}
          >
            <LayoutGrid size={12} />
            <span>Watchlist</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'timeline'}
            className={`view-switch-btn ${activeView === 'timeline' ? 'is-active' : ''}`}
            onClick={() => setActiveView('timeline')}
          >
            <MapIcon size={12} />
            <span>Timeline</span>
          </button>
        </div>
        <span className="brand-meta">
          {totalMedia} titles · {totalEvents} jumps
        </span>
      </div>

      <div className="topbar-controls">
        {/* Timeline-specific controls shown cleanly only in Timeline view */}
        {activeView === 'timeline' && (
          <>
        {/* Search titles & travelers */}
        <div className="search-wrap" role="search">
          <Search className="search-icon" size={14} strokeWidth={1.8} />
          <input
            type="text"
            className="search-input"
            placeholder="Search title or character..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && onSearchStep) {
                e.preventDefault();
                onSearchStep(e.shiftKey ? -1 : 1);
              } else if (e.key === 'Escape') {
                e.preventDefault();
                setSearchQuery('');
                (e.target as HTMLInputElement).blur();
              }
            }}
            aria-label="Search media titles or character names"
          />
          {!searchQuery && (
            <kbd className="search-kbd-hint" title="Quick search (Ctrl+K or /)">
              Ctrl+K
            </kbd>
          )}
          {searchQuery && (
            <button
              type="button"
              className="search-clear"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Single Filters button + popover */}
        <div className="popover-anchor" ref={filtersRef}>
          <button
            type="button"
            className={`tb-btn ${isFiltersOpen || activeFilterCount > 0 ? 'is-active' : ''}`}
            onClick={() => setFiltersOpen(!isFiltersOpen)}
            aria-expanded={isFiltersOpen}
            aria-haspopup="dialog"
          >
            <SlidersHorizontal size={13} strokeWidth={1.8} />
            <span>Filters</span>
            {activeFilterCount > 0 && <span className="tb-badge">{activeFilterCount}</span>}
          </button>

          {isFiltersOpen && (
            <div className="popover-panel filters-popover" role="dialog" aria-label="Filters">
              <div className="popover-head">
                <h2 className="popover-title">Filter Timeline</h2>
                {activeFilterCount > 0 && (
                  <button type="button" className="popover-clear" onClick={clearFilters}>
                    Clear all
                  </button>
                )}
              </div>

              <div className="filter-grid">
                <label className="filter-field">
                  <span className="filter-label">Saga</span>
                  <select
                    className="filter-select"
                    value={filters.saga}
                    onChange={(e) => setFilter('saga', e.target.value as SagaKey | 'all')}
                  >
                    {SAGA_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        {v === 'all' ? 'All sagas' : SAGA_LABELS[v]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="filter-field">
                  <span className="filter-label">Phase</span>
                  <select
                    className="filter-select"
                    value={filters.phase}
                    onChange={(e) => setFilter('phase', e.target.value)}
                  >
                    {PHASE_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        {v === 'all' ? 'All phases' : v === 'unphased' ? 'Unphased' : `Phase ${v}`}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="filter-field">
                  <span className="filter-label">Type</span>
                  <select
                    className="filter-select"
                    value={filters.type}
                    onChange={(e) => setFilter('type', e.target.value as MediaType | 'all')}
                  >
                    {TYPE_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        {v === 'all' ? 'All types' : TYPE_LABELS[v]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="filter-field">
                  <span className="filter-label">Studio</span>
                  <select
                    className="filter-select"
                    value={filters.studio}
                    onChange={(e) => setFilter('studio', e.target.value)}
                  >
                    {STUDIO_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        {v === 'all' ? 'All studios' : STUDIO_LABELS[v] ?? v}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="filter-field">
                  <span className="filter-label">Canon Status</span>
                  <select
                    className="filter-select"
                    value={filters.canon_status}
                    onChange={(e) => setFilter('canon_status', e.target.value as CanonKey | 'all')}
                  >
                    {CANON_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        {v === 'all' ? 'All canon' : CANON_LABELS[v]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="filter-field">
                  <span className="filter-label">Travel Type</span>
                  <select
                    className="filter-select"
                    value={filters.travel_type}
                    onChange={(e) => setFilter('travel_type', e.target.value as TravelFilter)}
                  >
                    {TRAVEL_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Compact Show minor Earths toggle */}
        <button
          type="button"
          className={`toggle-pill ${showMinorEarths ? 'is-on' : ''}`}
          onClick={toggleMinorEarths}
          aria-pressed={showMinorEarths}
          title={`Toggle ${minorEarthCount} minor Earth rails`}
        >
          <span className="toggle-track" aria-hidden="true">
            <span className="toggle-thumb" />
          </span>
          <span className="toggle-label-full">Show minor Earths</span>
        </button>

        {/* Fit All (Overview) button — compresses all 123 items into one screen with zero scroll */}
        <button
          type="button"
          className={`tb-btn ${isOverviewMode ? 'is-active' : ''}`}
          onClick={toggleOverviewMode}
          aria-pressed={isOverviewMode}
          title={isOverviewMode ? 'Exit single-screen overview' : 'Compress all stories into one screen'}
        >
          {isOverviewMode ? <Minimize2 size={13} strokeWidth={1.8} /> : <Maximize2 size={13} strokeWidth={1.8} />}
          <span>{isOverviewMode ? 'Expand' : 'Fit All'}</span>
        </button>

        {/* In Fit All mode: toggle ALL travel lines bold/bright vs dimmed */}
        {isOverviewMode && (
          <button
            type="button"
            className={`tb-btn ${overviewBoldLines ? 'is-lines-bold' : ''}`}
            onClick={toggleOverviewBoldLines}
            aria-pressed={overviewBoldLines}
            title={overviewBoldLines ? 'Dim travel lines' : 'Highlight all travel lines'}
          >
            {overviewBoldLines ? <Eye size={13} strokeWidth={1.8} /> : <EyeOff size={13} strokeWidth={1.8} />}
            <span>{overviewBoldLines ? 'Lines: Bold' : 'Lines: Dim'}</span>
          </button>
        )}

        {/* Optional sub-toggle: also bold green prerequisite lines */}
        {isOverviewMode && overviewBoldLines && (
          <button
            type="button"
            className={`tb-btn ${overviewBoldPrereqs ? 'is-prereqs-bold' : ''}`}
            onClick={toggleOverviewBoldPrereqs}
            aria-pressed={overviewBoldPrereqs}
            title="Include green prerequisite lines when lines are bold"
          >
            <span>{overviewBoldPrereqs ? 'Prereqs: On' : '+ Prereqs'}</span>
          </button>
        )}

        {/* Chronological vs Release order toggle */}
        <button
          type="button"
          className={`tb-btn tb-order-btn ${orderMode === 'release' ? 'is-active' : ''}`}
          onClick={toggleOrderMode}
          title="Toggle between Chronological (in-universe) and Release order"
        >
          <ArrowLeftRight size={13} strokeWidth={1.8} />
          <span>{orderMode === 'chronological' ? 'Story' : 'Release'}</span>
        </button>

        {/* Guided Story Tour button */}
        <button
          type="button"
          className={`tb-btn tb-btn-icon ${isTourActive ? 'is-active' : ''}`}
          onClick={() => setTourActive(!isTourActive)}
          title="Start Guided Story Tour"
          aria-label="Start Guided Story Tour"
        >
          <Compass size={14} strokeWidth={1.8} />
        </button>

        {/* Light / Dark theme toggle */}
        <button
          type="button"
          className="tb-btn tb-btn-icon"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle color theme"
        >
          {theme === 'dark' ? <Sun size={14} strokeWidth={1.8} /> : <Moon size={14} strokeWidth={1.8} />}
        </button>

        {/* Reset icon button */}
        <button
          type="button"
          className="tb-btn tb-btn-icon"
          onClick={resetAll}
          title="Reset search, filters, and focus"
          aria-label="Reset timeline"
        >
          <RotateCcw size={14} strokeWidth={1.8} />
        </button>
          </>
        )}

        {/* Watchlist-mode compact progress button */}
        {activeView === 'watchlist' && (
          <button
            type="button"
            className={`tb-btn tb-progress-pill ${watchedCount > 0 ? 'has-progress' : ''}`}
            onClick={() => setProgressOpen(true)}
            title="Open Smart Watch-Order & Breakdown"
          >
            <CheckCircle2 size={13} strokeWidth={2} />
            <span>{watchedPct}%</span>
            <span className="tb-progress-frac">{watchedCount}/{totalMedia}</span>
          </button>
        )}

        <div className="tb-tour-group" data-tour="bell-theme" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        {activeView === 'watchlist' && (
          <button
            type="button"
            className="tb-btn tb-btn-icon"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? <Sun size={14} strokeWidth={1.8} /> : <Moon size={14} strokeWidth={1.8} />}
          </button>
        )}

        {/* Persistent Notifications & Rating Reminders Bell */}
        <NotificationBell onOpenMedia={(id) => onOpenMedia?.(id)} />
        </div>

        {/* Tiny ? Legend popover (collapsed by default) */}
        <div className="popover-anchor" ref={legendRef}>
          <button
            type="button"
            className={`tb-btn tb-btn-icon ${isLegendOpen ? 'is-active' : ''}`}
            onClick={() => setLegendOpen(!isLegendOpen)}
            aria-expanded={isLegendOpen}
            aria-label="Open legend"
            title="Legend"
          >
            <HelpCircle size={14} strokeWidth={1.8} />
          </button>

          {isLegendOpen && (
            <div className="popover-panel legend-popover" role="dialog" aria-label="Map Legend">
              <div className="popover-head">
                <h2 className="popover-title">Legend</h2>
              </div>

              <div className="legend-section">
                <p className="legend-subheading">Travel Lines</p>
                <div className="legend-row">
                  <svg className="legend-swatch-line" viewBox="0 0 30 12" aria-hidden="true">
                    <path d="M2 6h26" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                  <span>Multiverse travel</span>
                </div>
                <div className="legend-row">
                  <svg className="legend-swatch-line" viewBox="0 0 30 12" aria-hidden="true">
                    <path d="M2 6h26" stroke="#D97706" strokeWidth="2" strokeDasharray="5 3.5" strokeLinecap="round" />
                  </svg>
                  <span>Time travel (same rail)</span>
                </div>
                <div className="legend-row">
                  <svg className="legend-swatch-line" viewBox="0 0 30 12" aria-hidden="true">
                    <path d="M2 6h26" stroke="#2563EB" strokeWidth="2.8" strokeLinecap="round" />
                    <path d="M2 6h26" stroke="#D97706" strokeWidth="1.2" strokeDasharray="4 4" strokeLinecap="round" />
                  </svg>
                  <span>Time + Multiverse</span>
                </div>
                <div className="legend-row">
                  <svg className="legend-swatch-line" viewBox="0 0 30 12" aria-hidden="true">
                    <path d="M2 6h26" stroke="#7C3AED" strokeWidth="1.8" strokeDasharray="2 3.5" strokeLinecap="round" />
                  </svg>
                  <span>Post-credits jump</span>
                </div>
              </div>

              <div className="legend-section">
                <p className="legend-subheading">Outside-Time Zones</p>
                <div className="legend-row">
                  <span className="legend-zone-chip tva" aria-hidden="true" />
                  <span>TVA · Outside Time</span>
                </div>
                <div className="legend-row">
                  <span className="legend-zone-chip void" aria-hidden="true" />
                  <span>The Void · End of Time</span>
                </div>
              </div>

              <div className="legend-section">
                <p className="legend-hint">
                  Hover any poster to highlight its arcs. Click a poster to inspect details or click a
                  character pill to trace every jump they made. Drag or scroll to pan horizontally.
                </p>
                <button
                  type="button"
                  className="onboard-replay-btn"
                  onClick={() => setOnboardingOpen(true)}
                >
                  <Compass size={12} />
                  <span>Replay 30s quick tour</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

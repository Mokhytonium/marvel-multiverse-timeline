import { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Clock,
  Download,
  Heart,
  LayoutGrid,
  List,
  ListOrdered,
  Map,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { mediaRows, prereqsByMedia } from '../data/loadData';
import { formatDuration, formatHoursShort, getMediaRuntime } from '../data/runtimes';
import { formatEarth, SAGA_LABELS, TYPE_LABELS } from '../lib/format';
import { getNextReadyTitles, type ProgressStats } from '../lib/watchGraph';
import { PosterImage } from './PosterCard';
import { useTimelineStore } from '../store';

interface WatchlistViewProps {
  stats: ProgressStats;
  spoilerHiddenIds: Set<string>;
  onOpenDetails: (mediaId: string) => void;
  onJumpToTimeline: (mediaId: string) => void;
  onOpenPlanner: () => void;
}

type StatusTab = 'all' | 'unwatched' | 'watched' | 'queue' | 'favorites';
type SortKey = 'chronological' | 'release' | 'rating' | 'runtime' | 'title';
type DisplayMode = 'grid' | 'list';

export function WatchlistView({
  stats,
  spoilerHiddenIds,
  onOpenDetails,
  onJumpToTimeline,
  onOpenPlanner,
}: WatchlistViewProps) {
  const {
    watchedIds,
    queueIds,
    favoriteIds,
    ratings,
    notes,
    watchedDates,
    orderMode,
    toggleWatched,
    toggleQueue,
    toggleFavorite,
    setRating,
    markManyWatched,
    unmarkManyWatched,
    importBackup,
    clearWatched,
  } = useTimelineStore();

  const [tab, setTab] = useState<StatusTab>('all');
  const [query, setQuery] = useState('');
  const [sagaFilter, setSagaFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [earthFilter, setEarthFilter] = useState('all');
  const [sortKey, setSortKey] = useState<SortKey>(orderMode);
  const [displayMode, setDisplayMode] = useState<DisplayMode>('grid');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const watchedSet = useMemo(() => new Set(watchedIds), [watchedIds]);
  const queueSet = useMemo(() => new Set(queueIds), [queueIds]);
  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const allEarths = useMemo(() => {
    const s = new Set(mediaRows.map((m) => m.primary_earth));
    return [...s].sort();
  }, []);

  const ratedValues = Object.values(ratings).filter((v) => v > 0);
  const avgRating = ratedValues.length
    ? (ratedValues.reduce((a, b) => a + b, 0) / ratedValues.length).toFixed(1)
    : '—';

  const upNext = useMemo(
    () => getNextReadyTitles(watchedSet, mediaRows, prereqsByMedia, orderMode).slice(0, 5),
    [watchedSet, orderMode],
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = mediaRows.filter((m) => {
      if (tab === 'unwatched' && watchedSet.has(m.id)) return false;
      if (tab === 'watched' && !watchedSet.has(m.id)) return false;
      if (tab === 'queue' && !queueSet.has(m.id)) return false;
      if (tab === 'favorites' && !favoriteSet.has(m.id)) return false;
      if (sagaFilter !== 'all' && m.saga !== sagaFilter) return false;
      if (typeFilter !== 'all' && m.type !== typeFilter) return false;
      if (earthFilter !== 'all' && m.primary_earth !== earthFilter) return false;
      if (q) {
        const hit =
          m.title.toLowerCase().includes(q) ||
          String(m.release_year).includes(q) ||
          formatEarth(m.primary_earth).toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortKey === 'release') return a.release_year - b.release_year || a.chronological_order - b.chronological_order;
      if (sortKey === 'rating') return (ratings[b.id] ?? 0) - (ratings[a.id] ?? 0) || a.chronological_order - b.chronological_order;
      if (sortKey === 'runtime') return getMediaRuntime(a) - getMediaRuntime(b);
      if (sortKey === 'title') return a.title.localeCompare(b.title);
      return a.chronological_order - b.chronological_order;
    });
  }, [tab, query, sagaFilter, typeFilter, earthFilter, sortKey, watchedSet, queueSet, favoriteSet, ratings]);

  const allShownWatched =
    filteredItems.length > 0 && filteredItems.every((m) => watchedSet.has(m.id));

  const handleExport = () => {
    const payload = {
      app: 'marvel-multiverse-timeline',
      version: 3,
      exportedAt: new Date().toISOString(),
      watchedIds,
      queueIds,
      favoriteIds,
      ratings,
      notes,
      watchedDates,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `marvel-watchlist-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        importBackup(parsed);
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <main className="wl-shell">
      <div className="wl-container">
        {/* Flat Swiss Editorial Header — zero bubbly SaaS card, zero neon CTAs */}
        <header className="wl-editorial-head">
          <div className="wl-head-row">
            <div className="wl-head-main">
              <div className="wl-head-title-line">
                <h2 className="wl-editorial-title">Watchlist</h2>
                <span className="wl-head-pct">{stats.pct}%</span>
              </div>
              <div className="wl-head-metrics">
                <span>
                  <strong>{stats.watchedCount}</strong> / {stats.totalCount} watched
                </span>
                <span className="wl-metric-sep" />
                <span>
                  <strong>{formatHoursShort(stats.watchedMinutes)}</strong> / {formatHoursShort(stats.totalMinutes)}
                </span>
                <span className="wl-metric-sep" />
                <span>
                  <strong>{avgRating}</strong> avg rating
                </span>
                <span className="wl-metric-sep" />
                <span>
                  <strong>{queueIds.length}</strong> queued
                </span>
                <span className="wl-metric-sep" />
                <span>
                  <strong>{favoriteIds.length}</strong> saved
                </span>
              </div>
            </div>

            <div className="wl-head-actions">
              <button type="button" className="wl-quiet-btn" onClick={onOpenPlanner}>
                <ListOrdered size={13} strokeWidth={1.8} />
                <span>Watch Order</span>
              </button>
              <button
                type="button"
                className="wl-quiet-icon-btn"
                onClick={handleExport}
                title="Export local backup (JSON)"
                aria-label="Export local backup"
              >
                <Download size={13} strokeWidth={1.8} />
              </button>
              <button
                type="button"
                className="wl-quiet-icon-btn"
                onClick={() => fileInputRef.current?.click()}
                title="Import local backup (JSON)"
                aria-label="Import local backup"
              >
                <Upload size={13} strokeWidth={1.8} />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                style={{ display: 'none' }}
                onChange={handleImport}
              />
            </div>
          </div>

          {/* Ultra-thin 2px Swiss hairline progress rail */}
          <div className="wl-hairline-progress" role="progressbar" aria-valuenow={stats.pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="wl-hairline-fill" style={{ width: `${stats.pct}%` }} />
          </div>
        </header>

        {/* Quiet Up Next Rail */}
        {upNext.length > 0 && (
          <section className="wl-upnext">
            <div className="wl-section-head">
              <h3>Up next</h3>
              <span>Prerequisites satisfied</span>
            </div>
            <div className="wl-upnext-row">
              {upNext.map((m) => (
                <div key={m.id} className="wl-upnext-card">
                  <button
                    type="button"
                    className="wl-upnext-poster"
                    onClick={() => onOpenDetails(m.id)}
                  >
                    <PosterImage media={m} isCompact />
                  </button>
                  <div className="wl-upnext-info">
                    <button
                      type="button"
                      className="wl-upnext-title"
                      onClick={() => onOpenDetails(m.id)}
                    >
                      {m.title}
                    </button>
                    <div className="wl-upnext-meta">
                      {m.release_year} · {formatDuration(getMediaRuntime(m))}
                    </div>
                    <div className="wl-upnext-btns">
                      <button
                        type="button"
                        className="wl-mini-btn is-watch"
                        onClick={() => toggleWatched(m.id)}
                      >
                        <Check size={10} strokeWidth={2.5} />
                        <span>Mark</span>
                      </button>
                      <button
                        type="button"
                        className="wl-mini-btn"
                        onClick={() => onJumpToTimeline(m.id)}
                        title="Locate on Timeline"
                      >
                        <Map size={10} strokeWidth={1.8} />
                        <span>Timeline</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Filter Tabs + Toolbar */}
        <section className="wl-controls">
          <div className="wl-tabs" role="tablist">
            {([
              ['all', 'All', mediaRows.length],
              ['unwatched', 'Unwatched', mediaRows.length - stats.watchedCount],
              ['watched', 'Watched', stats.watchedCount],
              ['queue', 'Queue', queueIds.length],
              ['favorites', 'Saved', favoriteIds.length],
            ] as [StatusTab, string, number][]).map(([key, label, count]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                className={`wl-tab ${tab === key ? 'is-active' : ''}`}
                onClick={() => setTab(key)}
              >
                <span>{label}</span>
                <span className="wl-tab-count">{count}</span>
              </button>
            ))}
          </div>

          <div className="wl-toolbar">
            <div className="cl-search wl-search">
              <Search size={13} className="cl-search-icon" />
              <input
                type="text"
                placeholder="Filter by title, year, or Earth"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button type="button" className="cl-search-clear" onClick={() => setQuery('')}>
                  <X size={12} />
                </button>
              )}
            </div>

            <select className="filter-select wl-select" value={sagaFilter} onChange={(e) => setSagaFilter(e.target.value)}>
              <option value="all">All sagas</option>
              {Object.entries(SAGA_LABELS).map(([k, label]) => (
                <option key={k} value={k}>{label}</option>
              ))}
            </select>

            <select className="filter-select wl-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="all">All types</option>
              {Object.entries(TYPE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>{label}</option>
              ))}
            </select>

            <select className="filter-select wl-select" value={earthFilter} onChange={(e) => setEarthFilter(e.target.value)}>
              <option value="all">All realities</option>
              {allEarths.map((e) => (
                <option key={e} value={e}>{formatEarth(e)}</option>
              ))}
            </select>

            <select className="filter-select wl-select" value={sortKey} onChange={(e) => setSortKey(e.target.value as SortKey)}>
              <option value="chronological">Story order</option>
              <option value="release">Release year</option>
              <option value="rating">Your rating</option>
              <option value="runtime">Shortest first</option>
              <option value="title">A–Z</option>
            </select>

            <div className="wl-view-toggle">
              <button
                type="button"
                className={`wl-icon-btn ${displayMode === 'grid' ? 'is-active' : ''}`}
                onClick={() => setDisplayMode('grid')}
                title="Grid view"
                aria-label="Grid view"
              >
                <LayoutGrid size={13} strokeWidth={1.8} />
              </button>
              <button
                type="button"
                className={`wl-icon-btn ${displayMode === 'list' ? 'is-active' : ''}`}
                onClick={() => setDisplayMode('list')}
                title="List view"
                aria-label="List view"
              >
                <List size={13} strokeWidth={1.8} />
              </button>
            </div>

            <button
              type="button"
              className="mini-action-btn"
              disabled={filteredItems.length === 0}
              onClick={() => {
                const ids = filteredItems.map((m) => m.id);
                if (allShownWatched) unmarkManyWatched(ids);
                else markManyWatched(ids);
              }}
            >
              {allShownWatched ? 'Unmark shown' : `Mark shown (${filteredItems.length})`}
            </button>

            {stats.watchedCount > 0 && (
              <button type="button" className="mini-action-btn danger" onClick={clearWatched} title="Reset watched list">
                <Trash2 size={11} strokeWidth={1.8} />
              </button>
            )}
          </div>
        </section>

        {/* Poster Grid */}
        {displayMode === 'grid' ? (
          filteredItems.length === 0 ? (
            <div className="planner-empty">No titles match these filters.</div>
          ) : (
            <section className="wl-grid">
              {filteredItems.map((m) => {
                const isWatched = watchedSet.has(m.id);
                const isQueued = queueSet.has(m.id);
                const isFav = favoriteSet.has(m.id);
                const rating = ratings[m.id] ?? 0;
                const hidden = spoilerHiddenIds.has(m.id);

                return (
                  <article
                    key={m.id}
                    className={`wl-poster-card ${isWatched ? 'is-watched' : ''} ${hidden ? 'is-spoiler-hidden' : ''}`}
                  >
                    <div
                      className="wl-poster-frame"
                      onClick={() => onOpenDetails(m.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onOpenDetails(m.id);
                        }
                      }}
                    >
                      <PosterImage media={m} />

                      {isWatched && (
                        <span className="wl-corner-check" title="Watched">
                          <Check size={11} strokeWidth={2.8} />
                        </span>
                      )}
                      {isFav && (
                        <span className="wl-corner-fav" title="Saved">
                          <Heart size={10} fill="currentColor" />
                        </span>
                      )}

                      <div className="wl-hover-bar" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className={`wl-action-dot ${isWatched ? 'is-watched' : ''}`}
                          onClick={() => toggleWatched(m.id)}
                          title={isWatched ? 'Mark unwatched' : 'Mark watched'}
                        >
                          <Check size={12} strokeWidth={2.4} />
                        </button>
                        <button
                          type="button"
                          className={`wl-action-dot ${isQueued ? 'is-queued' : ''}`}
                          onClick={() => toggleQueue(m.id)}
                          title={isQueued ? 'Remove from Queue' : 'Add to Queue'}
                        >
                          <Bookmark size={11} fill={isQueued ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          className={`wl-action-dot ${isFav ? 'is-fav' : ''}`}
                          onClick={() => toggleFavorite(m.id)}
                          title={isFav ? 'Remove from Saved' : 'Save'}
                        >
                          <Heart size={11} fill={isFav ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          className="wl-action-dot"
                          onClick={() => onJumpToTimeline(m.id)}
                          title="Locate on Timeline"
                        >
                          <Map size={11} />
                        </button>
                      </div>
                    </div>

                    <div className="wl-poster-meta">
                      <button
                        type="button"
                        className="wl-poster-title"
                        onClick={() => onOpenDetails(m.id)}
                        title={m.title}
                      >
                        {m.title}
                      </button>
                      <div className="wl-poster-sub">
                        <span>{m.release_year}</span>
                        <span>·</span>
                        <span>{formatDuration(getMediaRuntime(m))}</span>
                        {rating > 0 && (
                          <span className="wl-rating-badge">
                            <Star size={10} fill="currentColor" /> {rating}
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          )
        ) : (
          <section className="wl-table">
            {filteredItems.map((m) => {
              const isWatched = watchedSet.has(m.id);
              const isQueued = queueSet.has(m.id);
              const isFav = favoriteSet.has(m.id);
              const rating = ratings[m.id] ?? 0;

              return (
                <div key={m.id} className={`wl-row ${isWatched ? 'is-watched' : ''}`}>
                  <button
                    type="button"
                    className={`check-circle ${isWatched ? 'is-checked' : ''}`}
                    onClick={() => toggleWatched(m.id)}
                    aria-label={isWatched ? `Mark ${m.title} unwatched` : `Mark ${m.title} watched`}
                  >
                    {isWatched && <Check size={11} strokeWidth={2.8} />}
                  </button>

                  <button type="button" className="wl-row-thumb" onClick={() => onOpenDetails(m.id)}>
                    <PosterImage media={m} isCompact />
                  </button>

                  <button type="button" className="wl-row-info" onClick={() => onOpenDetails(m.id)}>
                    <span className="wl-row-title">{m.title}</span>
                    <span className="wl-row-sub">
                      {m.release_year} · {formatEarth(m.primary_earth)} · {TYPE_LABELS[m.type]} ·{' '}
                      <Clock size={10} style={{ verticalAlign: '-1px' }} /> {formatDuration(getMediaRuntime(m))}
                      {watchedDates[m.id] ? ` · ${watchedDates[m.id]}` : ''}
                    </span>
                  </button>

                  <div className="wl-row-stars" aria-label={`Rate ${m.title}`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        className={`wl-star-btn ${rating >= star ? 'is-filled' : ''}`}
                        onClick={() => setRating(m.id, star)}
                        aria-label={`${star} stars`}
                      >
                        <Star size={13} fill={rating >= star ? 'currentColor' : 'none'} />
                      </button>
                    ))}
                  </div>

                  <div className="wl-row-actions">
                    <button
                      type="button"
                      className={`wl-icon-btn ${isQueued ? 'is-queued' : ''}`}
                      onClick={() => toggleQueue(m.id)}
                      title="Toggle Queue"
                    >
                      <Bookmark size={13} fill={isQueued ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      className={`wl-icon-btn ${isFav ? 'is-fav' : ''}`}
                      onClick={() => toggleFavorite(m.id)}
                      title="Toggle Saved"
                    >
                      <Heart size={13} fill={isFav ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      className="wl-icon-btn"
                      onClick={() => onJumpToTimeline(m.id)}
                      title="Locate on Timeline"
                    >
                      <Map size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}

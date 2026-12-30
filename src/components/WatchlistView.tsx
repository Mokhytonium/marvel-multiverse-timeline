import { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Clock,
  Copy,
  Download,
  Heart,
  LayoutGrid,
  List,
  Map,
  Search,
  Share2,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { mediaRows, prereqsByMedia } from '../data/loadData';
import { formatDuration, formatHoursShort, getMediaRuntime } from '../data/runtimes';
import { formatEarth, SAGA_LABELS, TYPE_LABELS } from '../lib/format';
import { buildShareUrl } from '../lib/urlState';
import { getNextReadyTitles, type ProgressStats } from '../lib/watchGraph';
import { PosterImage } from './PosterCard';
import { useTimelineStore } from '../store';

interface WatchlistViewProps {
  stats: ProgressStats;
  orderedMediaIds: string[];
  spoilerHiddenIds: Set<string>;
  onOpenDetails: (mediaId: string) => void;
  onJumpToTimeline: (mediaId: string) => void;
  onOpenShare: () => void;
  onOpenPlanner: () => void;
}

type StatusTab = 'all' | 'unwatched' | 'watched' | 'queue' | 'favorites';
type SortKey = 'chronological' | 'release' | 'rating' | 'runtime' | 'title';
type DisplayMode = 'grid' | 'list';

export function WatchlistView({
  stats,
  orderedMediaIds,
  spoilerHiddenIds,
  onOpenDetails,
  onJumpToTimeline,
  onOpenShare,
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
    spoilerCutoffId,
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
  const [copiedLink, setCopiedLink] = useState(false);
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
    () => getNextReadyTitles(watchedSet, mediaRows, prereqsByMedia, orderMode).slice(0, 6),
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

  const handleCopyLink = async () => {
    const url = buildShareUrl({
      watchedIds,
      orderedMediaIds,
      order: orderMode,
      spoilerId: spoilerCutoffId,
    });
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleExport = () => {
    const payload = {
      app: 'marvel-multiverse-timeline',
      version: 2,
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
    a.download = `marvel-watchlist-backup-${new Date().toISOString().slice(0, 10)}.json`;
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

  // Ring math
  const r = 36;
  const c = 2 * Math.PI * r;
  const dashOffset = c - (c * stats.pct) / 100;

  return (
    <main className="wl-shell">
      <div className="wl-container">
        {/* Hero Progress Dashboard (Trakt + Letterboxd inspired) */}
        <section className="wl-hero">
          <div className="wl-hero-left">
            <svg className="wl-ring" viewBox="0 0 88 88" aria-hidden="true">
              <circle cx="44" cy="44" r={r} fill="none" stroke="var(--border)" strokeWidth="7.5" />
              <circle
                cx="44"
                cy="44"
                r={r}
                fill="none"
                stroke={stats.rank.accent}
                strokeWidth="7.5"
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 44 44)"
                style={{ transition: 'stroke-dashoffset 0.35s ease' }}
              />
              <text x="44" y="49" textAnchor="middle" className="wl-ring-text">
                {stats.pct}%
              </text>
            </svg>
            <div className="wl-hero-meta">
              <div className="wl-rank-row">
                <span className="rank-pill" style={{ background: stats.rank.accent }}>
                  {stats.rank.label}
                </span>
                <span className="wl-hero-sub">
                  {stats.watchedCount} of {stats.totalCount} watched
                </span>
              </div>
              <h2 className="wl-hero-title">My Marvel Watchlist</h2>
              <div className="wl-hero-stats">
                <span><strong>{formatHoursShort(stats.watchedMinutes)}</strong> watched</span>
                <span>·</span>
                <span><strong>{formatHoursShort(stats.remainingMinutes)}</strong> left</span>
                <span>·</span>
                <span><strong>{avgRating}</strong> avg ★</span>
                <span>·</span>
                <span><strong>{queueIds.length}</strong> queued</span>
                <span>·</span>
                <span><strong>{favoriteIds.length}</strong> ♥</span>
              </div>
            </div>
          </div>

          <div className="wl-hero-actions">
            <button type="button" className="btn-primary-sm" onClick={onOpenShare}>
              <Share2 size={13} />
              <span>Share Card</span>
            </button>
            <button type="button" className="btn-secondary-sm" onClick={onOpenPlanner}>
              <Sparkles size={13} />
              <span>Smart Order</span>
            </button>
            <button type="button" className="btn-secondary-sm" onClick={handleCopyLink}>
              {copiedLink ? <Check size={13} /> : <Copy size={13} />}
              <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
            </button>
            <button type="button" className="btn-secondary-sm" onClick={handleExport} title="Export JSON backup">
              <Download size={13} />
            </button>
            <button
              type="button"
              className="btn-secondary-sm"
              onClick={() => fileInputRef.current?.click()}
              title="Import JSON backup"
            >
              <Upload size={13} />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={handleImport}
            />
          </div>
        </section>

        {/* Up Next Strip (Trakt-style) */}
        {upNext.length > 0 && (
          <section className="wl-upnext">
            <div className="wl-section-head">
              <h3>Up Next</h3>
              <span>Ready to watch with zero missing prerequisites</span>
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
                      {m.release_year} · {formatDuration(getMediaRuntime(m))} · {formatEarth(m.primary_earth)}
                    </div>
                    <div className="wl-upnext-btns">
                      <button
                        type="button"
                        className="wl-mini-btn is-watch"
                        onClick={() => toggleWatched(m.id)}
                      >
                        <Check size={11} strokeWidth={2.8} />
                        <span>Watched</span>
                      </button>
                      <button
                        type="button"
                        className="wl-mini-btn"
                        onClick={() => onJumpToTimeline(m.id)}
                        title="Locate on Timeline"
                      >
                        <Map size={11} />
                        <span>Map</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Filter Tabs + Search + Sort + Grid/List */}
        <section className="wl-controls">
          <div className="wl-tabs" role="tablist">
            {([
              ['all', `All (${mediaRows.length})`],
              ['unwatched', `Unwatched (${mediaRows.length - stats.watchedCount})`],
              ['watched', `Watched (${stats.watchedCount})`],
              ['queue', `Queue (${queueIds.length})`],
              ['favorites', `Favorites (${favoriteIds.length})`],
            ] as [StatusTab, string][]).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                className={`wl-tab ${tab === key ? 'is-active' : ''}`}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="wl-toolbar">
            <div className="cl-search wl-search">
              <Search size={14} className="cl-search-icon" />
              <input
                type="text"
                placeholder="Search title, year, or Earth..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button type="button" className="cl-search-clear" onClick={() => setQuery('')}>
                  <X size={13} />
                </button>
              )}
            </div>

            <select className="filter-select wl-select" value={sagaFilter} onChange={(e) => setSagaFilter(e.target.value)}>
              <option value="all">All Sagas</option>
              {Object.entries(SAGA_LABELS).map(([k, label]) => (
                <option key={k} value={k}>{label}</option>
              ))}
            </select>

            <select className="filter-select wl-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="all">All Types</option>
              {Object.entries(TYPE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>{label}</option>
              ))}
            </select>

            <select className="filter-select wl-select" value={earthFilter} onChange={(e) => setEarthFilter(e.target.value)}>
              <option value="all">All Earths</option>
              {allEarths.map((e) => (
                <option key={e} value={e}>{formatEarth(e)}</option>
              ))}
            </select>

            <select className="filter-select wl-select" value={sortKey} onChange={(e) => setSortKey(e.target.value as SortKey)}>
              <option value="chronological">Sort: Story Order</option>
              <option value="release">Sort: Release Year</option>
              <option value="rating">Sort: My Rating</option>
              <option value="runtime">Sort: Shortest</option>
              <option value="title">Sort: A–Z</option>
            </select>

            <div className="wl-view-toggle">
              <button
                type="button"
                className={`wl-icon-btn ${displayMode === 'grid' ? 'is-active' : ''}`}
                onClick={() => setDisplayMode('grid')}
                title="Poster Grid"
                aria-label="Poster Grid"
              >
                <LayoutGrid size={14} />
              </button>
              <button
                type="button"
                className={`wl-icon-btn ${displayMode === 'list' ? 'is-active' : ''}`}
                onClick={() => setDisplayMode('list')}
                title="List View"
                aria-label="List View"
              >
                <List size={14} />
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
                <Trash2 size={12} />
              </button>
            )}
          </div>
        </section>

        {/* Poster Grid (Letterboxd style) */}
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

                      {/* Status ribbon corner */}
                      {isWatched && (
                        <span className="wl-corner-check" title="Watched">
                          <Check size={12} strokeWidth={3} />
                        </span>
                      )}
                      {isFav && (
                        <span className="wl-corner-fav" title="Favorite">
                          <Heart size={11} fill="currentColor" />
                        </span>
                      )}

                      {/* Hover Quick Actions Bar */}
                      <div className="wl-hover-bar" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className={`wl-action-dot ${isWatched ? 'is-watched' : ''}`}
                          onClick={() => toggleWatched(m.id)}
                          title={isWatched ? 'Mark unwatched' : 'Mark watched'}
                        >
                          <Check size={13} strokeWidth={2.6} />
                        </button>
                        <button
                          type="button"
                          className={`wl-action-dot ${isQueued ? 'is-queued' : ''}`}
                          onClick={() => toggleQueue(m.id)}
                          title={isQueued ? 'Remove from Queue' : 'Add to Queue'}
                        >
                          <Bookmark size={12} fill={isQueued ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          className={`wl-action-dot ${isFav ? 'is-fav' : ''}`}
                          onClick={() => toggleFavorite(m.id)}
                          title={isFav ? 'Unfavorite' : 'Favorite'}
                        >
                          <Heart size={12} fill={isFav ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          className="wl-action-dot"
                          onClick={() => onJumpToTimeline(m.id)}
                          title="View on Timeline"
                        >
                          <Map size={12} />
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
          /* List View (IMDb / Letterboxd diary style) */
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
                    {isWatched && <Check size={12} strokeWidth={2.8} />}
                  </button>

                  <button type="button" className="wl-row-thumb" onClick={() => onOpenDetails(m.id)}>
                    <PosterImage media={m} isCompact />
                  </button>

                  <button type="button" className="wl-row-info" onClick={() => onOpenDetails(m.id)}>
                    <span className="wl-row-title">{m.title}</span>
                    <span className="wl-row-sub">
                      {m.release_year} · {formatEarth(m.primary_earth)} · {TYPE_LABELS[m.type]} ·{' '}
                      <Clock size={10} style={{ verticalAlign: '-1px' }} /> {formatDuration(getMediaRuntime(m))}
                      {watchedDates[m.id] ? ` · Watched ${watchedDates[m.id]}` : ''}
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
                      title="Toggle Favorite"
                    >
                      <Heart size={13} fill={isFav ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      className="wl-icon-btn"
                      onClick={() => onJumpToTimeline(m.id)}
                      title="View on Timeline"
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

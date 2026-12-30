import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  EyeOff,
  Search,
  Share2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { mediaById, mediaRows, prereqsByMedia } from '../data/loadData';
import { formatDuration, formatHoursShort, getMediaRuntime } from '../data/runtimes';
import { formatEarth, TYPE_LABELS } from '../lib/format';
import { buildShareUrl } from '../lib/urlState';
import {
  buildWatchPlan,
  getNextReadyTitles,
  type GroupProgress,
  type ProgressStats,
} from '../lib/watchGraph';
import { PosterImage } from './PosterCard';
import { useTimelineStore } from '../store';

interface ProgressDashboardProps {
  stats: ProgressStats;
  orderedMediaIds: string[];
  onClose: () => void;
  onJumpToMedia: (mediaId: string) => void;
  onOpenShare: () => void;
}

type TabKey = 'checklist' | 'planner' | 'breakdown';
type ChecklistFilter = 'all' | 'unwatched' | 'watched' | 'movie' | 'series' | 'infinity' | 'multiverse';

export function ProgressDashboard({
  stats,
  orderedMediaIds,
  onClose,
  onJumpToMedia,
  onOpenShare,
}: ProgressDashboardProps) {
  const {
    watchedIds,
    toggleWatched,
    markManyWatched,
    unmarkManyWatched,
    clearWatched,
    orderMode,
    spoilerCutoffId,
    setSpoilerCutoffId,
  } = useTimelineStore();

  const [tab, setTab] = useState<TabKey>('checklist');
  const [filter, setFilter] = useState<ChecklistFilter>('all');
  const [query, setQuery] = useState('');
  const [targetId, setTargetId] = useState<string>('mcu-039'); // Avengers: Doomsday
  const [breakdownKey, setBreakdownKey] = useState<'saga' | 'phase' | 'earth' | 'type'>('saga');
  const [copiedLink, setCopiedLink] = useState(false);

  const watchedSet = useMemo(() => new Set(watchedIds), [watchedIds]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const sortedTargets = useMemo(
    () =>
      [...mediaRows].sort((a, b) =>
        orderMode === 'release'
          ? a.release_year - b.release_year || a.chronological_order - b.chronological_order
          : a.chronological_order - b.chronological_order,
      ),
    [orderMode],
  );

  const filteredChecklist = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortedTargets.filter((m) => {
      if (filter === 'unwatched' && watchedSet.has(m.id)) return false;
      if (filter === 'watched' && !watchedSet.has(m.id)) return false;
      if (filter === 'movie' && m.type !== 'movie') return false;
      if (filter === 'series' && m.type !== 'series') return false;
      if (filter === 'infinity' && m.saga !== 'infinity') return false;
      if (filter === 'multiverse' && m.saga !== 'multiverse') return false;
      if (q) {
        const hit =
          m.title.toLowerCase().includes(q) ||
          String(m.release_year).includes(q) ||
          formatEarth(m.primary_earth).toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [sortedTargets, filter, query, watchedSet]);

  const allVisibleWatched =
    filteredChecklist.length > 0 && filteredChecklist.every((m) => watchedSet.has(m.id));

  const watchPlan = useMemo(
    () => buildWatchPlan(targetId, watchedSet, orderMode, mediaById, prereqsByMedia),
    [targetId, watchedSet, orderMode],
  );

  const nextReady = useMemo(
    () => getNextReadyTitles(watchedSet, mediaRows, prereqsByMedia, orderMode).slice(0, 4),
    [watchedSet, orderMode],
  );

  const handleCopyShareLink = async () => {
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
      // Ignore
    }
  };

  const renderGroupList = (groups: GroupProgress[]) => (
    <div className="progress-group-list">
      {groups.map((g) => {
        const allDone = g.total > 0 && g.watched === g.total;
        return (
          <div key={g.key} className="progress-group-card">
            <div className="progress-group-head">
              <div>
                <div className="progress-group-label">{g.label}</div>
                <div className="progress-group-count">
                  {g.watched} of {g.total} watched · {formatHoursShort(g.watchedMinutes)} / {formatHoursShort(g.totalMinutes)}
                </div>
              </div>
              <div className="progress-group-actions">
                <span className="progress-group-pct" style={{ color: allDone ? '#059669' : 'var(--text)' }}>
                  {g.pct}%
                </span>
                <button
                  type="button"
                  className="mini-action-btn"
                  onClick={() => (allDone ? unmarkManyWatched(g.ids) : markManyWatched(g.ids))}
                >
                  {allDone ? 'Clear' : 'Mark all'}
                </button>
              </div>
            </div>
            <div className="progress-bar-track">
              <div
                className="progress-bar-fill"
                style={{ width: `${g.pct}%`, background: allDone ? '#059669' : '#2563EB' }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );

  const r = 34;
  const c = 2 * Math.PI * r;
  const dashOffset = c - (c * stats.pct) / 100;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Multiverse Progress Checklist"
    >
      <div className="progress-modal is-redesigned" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="pd-header">
          <div className="pd-hero">
            <svg className="pd-ring" viewBox="0 0 84 84" aria-hidden="true">
              <circle cx="42" cy="42" r={r} fill="none" stroke="var(--border)" strokeWidth="7" />
              <circle
                cx="42"
                cy="42"
                r={r}
                fill="none"
                stroke={stats.rank.accent}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 42 42)"
                style={{ transition: 'stroke-dashoffset 0.35s ease' }}
              />
              <text x="42" y="47" textAnchor="middle" className="pd-ring-text">
                {stats.pct}%
              </text>
            </svg>
            <div className="pd-hero-copy">
              <div className="pd-rank-line">
                <span className="rank-pill" style={{ background: stats.rank.accent }}>
                  {stats.rank.label}
                </span>
                <span className="pd-hero-stats">
                  <strong>{stats.watchedCount}</strong>/{stats.totalCount} titles ·{' '}
                  {formatHoursShort(stats.watchedMinutes)} watched · {stats.earthsCompleted}/{stats.earthsTotal} Earths 100%
                </span>
              </div>
              <h2 className="pd-title">Watch Checklist & Multiverse Progress</h2>
            </div>
          </div>

          <div className="pd-head-actions">
            <button type="button" className="btn-primary-sm" onClick={onOpenShare}>
              <Share2 size={13} />
              <span>Share Card</span>
            </button>
            <button type="button" className="btn-secondary-sm" onClick={handleCopyShareLink}>
              {copiedLink ? <Check size={13} /> : <Copy size={13} />}
              <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
            </button>
            <button type="button" className="drawer-close" onClick={onClose} aria-label="Close checklist">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="pd-tabs" role="tablist">
          {([
            ['checklist', `Checklist (${stats.totalCount})`],
            ['planner', 'Smart Watch-Order'],
            ['breakdown', 'Stats & Bulk Actions'],
          ] as [TabKey, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className={`pd-tab ${tab === key ? 'is-active' : ''}`}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="pd-body">
          {tab === 'checklist' && (
            <div className="cl-wrap">
              <div className="cl-toolbar">
                <div className="cl-search">
                  <Search size={14} className="cl-search-icon" />
                  <input
                    type="text"
                    placeholder="Search title, year, or Earth..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label="Filter checklist"
                  />
                  {query && (
                    <button type="button" className="cl-search-clear" onClick={() => setQuery('')}>
                      <X size={13} />
                    </button>
                  )}
                </div>

                <div className="cl-bulk-actions">
                  <button
                    type="button"
                    className="mini-action-btn"
                    disabled={filteredChecklist.length === 0}
                    onClick={() => {
                      const ids = filteredChecklist.map((m) => m.id);
                      if (allVisibleWatched) unmarkManyWatched(ids);
                      else markManyWatched(ids);
                    }}
                  >
                    {allVisibleWatched ? 'Unmark shown' : `Mark shown (${filteredChecklist.length})`}
                  </button>
                  {stats.watchedCount > 0 && (
                    <button type="button" className="mini-action-btn danger" onClick={clearWatched}>
                      <Trash2 size={12} />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="cl-chips">
                {([
                  ['all', 'All'],
                  ['unwatched', 'Unwatched'],
                  ['watched', 'Watched'],
                  ['movie', 'Movies'],
                  ['series', 'Series'],
                  ['infinity', 'Infinity Saga'],
                  ['multiverse', 'Multiverse Saga'],
                ] as [ChecklistFilter, string][]).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`cl-chip ${filter === key ? 'is-active' : ''}`}
                    onClick={() => setFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {filteredChecklist.length === 0 ? (
                <div className="planner-empty">
                  <span>No titles match your current search or filter.</span>
                </div>
              ) : (
                <div className="cl-grid">
                  {filteredChecklist.map((m) => {
                    const done = watchedSet.has(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        className={`cl-card ${done ? 'is-done' : ''}`}
                        onClick={() => toggleWatched(m.id)}
                        aria-pressed={done}
                      >
                        <div className="cl-thumb">
                          <PosterImage media={m} isCompact />
                        </div>
                        <div className="cl-info">
                          <span className="cl-title">{m.title}</span>
                          <span className="cl-meta">
                            {m.release_year} · {TYPE_LABELS[m.type]} · {formatDuration(getMediaRuntime(m))}
                          </span>
                          <span className="cl-earth">{formatEarth(m.primary_earth)}</span>
                        </div>
                        <span className={`cl-check ${done ? 'is-checked' : ''}`} aria-hidden="true">
                          {done && <Check size={12} strokeWidth={3} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'planner' && (
            <div className="planner-section">
              <div className="planner-target-row">
                <label className="planner-label">
                  <span>Pick a movie or show you want to watch:</span>
                  <select
                    className="filter-select"
                    value={targetId}
                    onChange={(e) => setTargetId(e.target.value)}
                  >
                    {sortedTargets.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title} ({m.release_year})
                      </option>
                    ))}
                  </select>
                </label>
                <div className="planner-summary-card">
                  <div>
                    <strong>{watchPlan.remainingIds.length}</strong> titles left
                  </div>
                  <div className="planner-summary-sep">·</div>
                  <div>
                    <strong>{formatDuration(watchPlan.remainingMinutes)}</strong> runtime
                  </div>
                </div>
              </div>

              {watchPlan.allPrereqIds.length === 0 ? (
                <div className="planner-empty">
                  <Sparkles size={16} />
                  <span>Standalone entry — no prerequisite stories required.</span>
                </div>
              ) : (
                <div className="cl-grid">
                  {watchPlan.allPrereqIds.map((id, idx) => {
                    const m = mediaById.get(id);
                    if (!m) return null;
                    const done = watchedSet.has(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        className={`cl-card ${done ? 'is-done' : ''}`}
                        onClick={() => toggleWatched(id)}
                        aria-pressed={done}
                      >
                        <div className="cl-thumb">
                          <PosterImage media={m} isCompact />
                          <span className="cl-step-badge">{idx + 1}</span>
                        </div>
                        <div className="cl-info">
                          <span className="cl-title">{m.title}</span>
                          <span className="cl-meta">
                            {m.release_year} · {formatDuration(getMediaRuntime(m))}
                          </span>
                          <span className="cl-earth">{formatEarth(m.primary_earth)}</span>
                        </div>
                        <span className={`cl-check ${done ? 'is-checked' : ''}`} aria-hidden="true">
                          {done && <Check size={12} strokeWidth={3} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {nextReady.length > 0 && (
                <div className="next-ready-box">
                  <h3 className="drawer-section-title">Next Ready To Watch (0 Missing Prerequisites)</h3>
                  <div className="next-ready-chips">
                    {nextReady.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className="next-ready-chip"
                        onClick={() => {
                          onClose();
                          onJumpToMedia(m.id);
                        }}
                      >
                        <span>{m.title}</span>
                        <span className="next-ready-time">{formatDuration(getMediaRuntime(m))}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'breakdown' && (
            <div className="bd-wrap">
              <div className="cl-chips">
                {([
                  ['saga', 'By Saga'],
                  ['phase', 'By Phase'],
                  ['earth', 'By Earth'],
                  ['type', 'By Type'],
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`cl-chip ${breakdownKey === key ? 'is-active' : ''}`}
                    onClick={() => setBreakdownKey(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {breakdownKey === 'saga' && renderGroupList(stats.bySaga)}
              {breakdownKey === 'phase' && renderGroupList(stats.byPhase)}
              {breakdownKey === 'earth' && renderGroupList(stats.byEarth)}
              {breakdownKey === 'type' && renderGroupList(stats.byType)}
            </div>
          )}
        </div>

        {/* Clean Footer Spoiler Bar */}
        <div className="pd-footer">
          <div className="spoiler-bar-label">
            <EyeOff size={13} />
            <span>Spoiler-Free Cutoff</span>
          </div>
          <select
            className="filter-select spoiler-select"
            value={spoilerCutoffId ?? ''}
            onChange={(e) => setSpoilerCutoffId(e.target.value || null)}
          >
            <option value="">Off — show all titles & jumps</option>
            {sortedTargets.map((m) => (
              <option key={m.id} value={m.id}>
                Hide everything after: {m.title} ({m.release_year})
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

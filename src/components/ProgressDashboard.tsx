import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, EyeOff, Share2, Sparkles, Trash2, X } from 'lucide-react';
import { mediaById, mediaRows, prereqsByMedia } from '../data/loadData';
import { formatDuration, formatHoursShort, getMediaRuntime } from '../data/runtimes';
import { formatEarth } from '../lib/format';
import { buildShareUrl } from '../lib/urlState';
import {
  buildWatchPlan,
  getNextReadyTitles,
  type GroupProgress,
  type ProgressStats,
} from '../lib/watchGraph';
import { useTimelineStore } from '../store';

interface ProgressDashboardProps {
  stats: ProgressStats;
  orderedMediaIds: string[];
  onClose: () => void;
  onJumpToMedia: (mediaId: string) => void;
  onOpenShare: () => void;
}

type TabKey = 'planner' | 'saga' | 'phase' | 'earth' | 'type';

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

  const [tab, setTab] = useState<TabKey>('planner');
  const [targetId, setTargetId] = useState<string>('mcu-039'); // Avengers: Doomsday
  const [copiedLink, setCopiedLink] = useState(false);

  const watchedSet = useMemo(() => new Set(watchedIds), [watchedIds]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const watchPlan = useMemo(
    () => buildWatchPlan(targetId, watchedSet, orderMode, mediaById, prereqsByMedia),
    [targetId, watchedSet, orderMode],
  );

  const nextReady = useMemo(
    () => getNextReadyTitles(watchedSet, mediaRows, prereqsByMedia, orderMode).slice(0, 4),
    [watchedSet, orderMode],
  );

  const sortedTargets = useMemo(
    () => [...mediaRows].sort((a, b) => a.chronological_order - b.chronological_order),
    [],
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
          <div key={g.key} className="progress-group-row">
            <div className="progress-group-head">
              <span className="progress-group-label">{g.label}</span>
              <div className="progress-group-actions">
                <span className="progress-group-count">
                  {g.watched}/{g.total} · {g.pct}% · {formatHoursShort(g.totalMinutes)}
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

  // SVG Ring Math
  const r = 42;
  const c = 2 * Math.PI * r;
  const dashOffset = c - (c * stats.pct) / 100;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Multiverse Progress Dashboard">
      <div className="progress-modal" onClick={(e) => e.stopPropagation()}>
        <div className="progress-modal-head">
          <div className="progress-hero">
            <svg className="progress-ring-svg" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r={r} fill="none" stroke="var(--border)" strokeWidth="9" />
              <circle
                cx="50"
                cy="50"
                r={r}
                fill="none"
                stroke={stats.rank.accent}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 50 50)"
              />
              <text x="50" y="55" textAnchor="middle" className="progress-ring-text">
                {stats.pct}%
              </text>
            </svg>
            <div>
              <div className="progress-rank-row">
                <span className="rank-pill" style={{ background: stats.rank.accent }}>
                  {stats.rank.label}
                </span>
                <span className="progress-sub-meta">
                  {stats.watchedCount}/{stats.totalCount} titles · {stats.earthsCompleted}/{stats.earthsTotal} Earths 100%
                </span>
              </div>
              <h2 className="progress-title">Multiverse Watch Checklist</h2>
              <p className="progress-caption">
                {formatHoursShort(stats.watchedMinutes)} watched · {formatHoursShort(stats.remainingMinutes)} left · {stats.rank.subtitle}
              </p>
            </div>
          </div>

          <div className="progress-head-actions">
            <button type="button" className="btn-primary-sm" onClick={onOpenShare}>
              <Share2 size={13} />
              <span>Share Card</span>
            </button>
            <button type="button" className="btn-secondary-sm" onClick={handleCopyShareLink}>
              {copiedLink ? <Check size={13} /> : <Copy size={13} />}
              <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
            </button>
            <button type="button" className="drawer-close" onClick={onClose} aria-label="Close progress dashboard">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Spoiler-Free Cutoff control */}
        <div className="spoiler-bar">
          <div className="spoiler-bar-label">
            <EyeOff size={13} />
            <span>Spoiler-Free Cutoff</span>
          </div>
          <select
            className="filter-select spoiler-select"
            value={spoilerCutoffId ?? ''}
            onChange={(e) => setSpoilerCutoffId(e.target.value || null)}
          >
            <option value="">Off (show all titles & travel arcs)</option>
            {sortedTargets.map((m) => (
              <option key={m.id} value={m.id}>
                Up to: {m.title} ({m.release_year})
              </option>
            ))}
          </select>
          {stats.watchedCount > 0 && (
            <button type="button" className="mini-action-btn danger" onClick={clearWatched}>
              <Trash2 size={12} />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="progress-tabs" role="tablist">
          {([
            ['planner', 'Smart Watch-Order'],
            ['saga', 'By Saga'],
            ['phase', 'By Phase'],
            ['earth', 'By Earth'],
            ['type', 'By Type'],
          ] as [TabKey, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className={`progress-tab ${tab === key ? 'is-active' : ''}`}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="progress-modal-body">
          {tab === 'planner' && (
            <div className="planner-section">
              <div className="planner-target-row">
                <label className="planner-label">
                  <span>I want to watch:</span>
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
                <div className="planner-summary">
                  <strong>{watchPlan.remainingIds.length}</strong> remaining ·{' '}
                  <strong>{formatDuration(watchPlan.remainingMinutes)}</strong> left
                  <span className="planner-summary-sub">
                    ({watchPlan.watchedPrereqCount}/{watchPlan.allPrereqIds.length} prerequisites done)
                  </span>
                </div>
              </div>

              {watchPlan.allPrereqIds.length === 0 ? (
                <div className="planner-empty">
                  <Sparkles size={16} />
                  <span>Standalone entry! No prerequisite stories required — jump right in.</span>
                </div>
              ) : (
                <div className="planner-list">
                  {watchPlan.allPrereqIds.map((id, idx) => {
                    const m = mediaById.get(id);
                    if (!m) return null;
                    const done = watchedSet.has(id);
                    return (
                      <div key={id} className={`planner-item ${done ? 'is-done' : ''}`}>
                        <button
                          type="button"
                          className={`check-circle ${done ? 'is-checked' : ''}`}
                          onClick={() => toggleWatched(id)}
                          aria-label={done ? `Mark ${m.title} unwatched` : `Mark ${m.title} watched`}
                        >
                          {done && <Check size={12} strokeWidth={2.8} />}
                        </button>
                        <button
                          type="button"
                          className="planner-item-main"
                          onClick={() => {
                            onClose();
                            onJumpToMedia(id);
                          }}
                        >
                          <span className="planner-step">{idx + 1}</span>
                          <span className="planner-item-title">{m.title}</span>
                          <span className="planner-item-meta">
                            {formatEarth(m.primary_earth)} · {formatDuration(getMediaRuntime(m))}
                          </span>
                        </button>
                      </div>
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

          {tab === 'saga' && renderGroupList(stats.bySaga)}
          {tab === 'phase' && renderGroupList(stats.byPhase)}
          {tab === 'earth' && renderGroupList(stats.byEarth)}
          {tab === 'type' && renderGroupList(stats.byType)}
        </div>
      </div>
    </div>
  );
}

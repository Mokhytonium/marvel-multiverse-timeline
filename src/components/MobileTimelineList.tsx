import { useMemo } from 'react';
import { Check, Clock, EyeOff, Share2 } from 'lucide-react';
import { formatDuration, getMediaRuntime } from '../data/runtimes';
import type { MediaRow } from '../data/types';
import { formatEarth, TYPE_LABELS } from '../lib/format';
import type { ProgressStats } from '../lib/watchGraph';
import { PosterImage } from './PosterCard';
import { useTimelineStore } from '../store';

interface MobileTimelineListProps {
  mediaRows: MediaRow[];
  matchedMediaIds: Set<string>;
  spoilerHiddenIds: Set<string>;
  stats: ProgressStats;
  onSelectMedia: (mediaId: string) => void;
  onOpenProgress: () => void;
  onOpenShare: () => void;
}

export function MobileTimelineList({
  mediaRows,
  matchedMediaIds,
  spoilerHiddenIds,
  stats,
  onSelectMedia,
  onOpenProgress,
  onOpenShare,
}: MobileTimelineListProps) {
  const { watchedIds, toggleWatched, orderMode } = useTimelineStore();
  const watchedSet = useMemo(() => new Set(watchedIds), [watchedIds]);

  const items = useMemo(() => {
    const filtered = mediaRows.filter((m) => matchedMediaIds.has(m.id));
    return filtered.sort((a, b) =>
      orderMode === 'release'
        ? a.release_year - b.release_year || a.chronological_order - b.chronological_order
        : a.chronological_order - b.chronological_order,
    );
  }, [mediaRows, matchedMediaIds, orderMode]);

  return (
    <div className="mobile-timeline">
      <div className="mobile-progress-banner">
        <button type="button" className="mobile-progress-main" onClick={onOpenProgress}>
          <div className="mobile-progress-top">
            <span className="rank-pill" style={{ background: stats.rank.accent }}>
              {stats.rank.label}
            </span>
            <span className="mobile-progress-pct">{stats.pct}%</span>
          </div>
          <div className="progress-bar-track">
            <div
              className="progress-bar-fill"
              style={{ width: `${stats.pct}%`, background: stats.rank.accent }}
            />
          </div>
          <div className="mobile-progress-sub">
            {stats.watchedCount} / {stats.totalCount} watched · Tap for Smart Watch-Order
          </div>
        </button>
        <button
          type="button"
          className="mobile-share-icon"
          onClick={onOpenShare}
          aria-label="Open share card"
        >
          <Share2 size={16} />
        </button>
      </div>

      <div className="mobile-list">
        {items.map((m) => {
          const done = watchedSet.has(m.id);
          const hidden = spoilerHiddenIds.has(m.id);
          return (
            <div
              key={m.id}
              className={`mobile-item ${done ? 'is-watched' : ''} ${hidden ? 'is-spoiler-hidden' : ''}`}
            >
              <button
                type="button"
                className={`check-circle ${done ? 'is-checked' : ''}`}
                onClick={() => toggleWatched(m.id)}
                aria-label={done ? `Mark ${m.title} unwatched` : `Mark ${m.title} watched`}
              >
                {done && <Check size={12} strokeWidth={2.8} />}
              </button>

              <button
                type="button"
                className="mobile-item-body"
                onClick={() => onSelectMedia(m.id)}
              >
                <div className="mobile-thumb">
                  <PosterImage media={m} isCompact />
                  {hidden && (
                    <div className="spoiler-card-mask is-mini" aria-hidden="true">
                      <EyeOff size={12} />
                    </div>
                  )}
                </div>
                <div className="mobile-item-info">
                  <span className="mobile-item-title">{m.title}</span>
                  <span className="mobile-item-meta">
                    {formatEarth(m.primary_earth)} · {orderMode === 'release' ? m.release_year : m.timeline_tag} · {TYPE_LABELS[m.type]}
                  </span>
                  <span className="mobile-item-runtime">
                    <Clock size={10} /> {formatDuration(getMediaRuntime(m))}
                  </span>
                </div>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

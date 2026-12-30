import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Check, Star } from 'lucide-react';
import { mediaById, mediaRows, prereqsByMedia } from '../data/loadData';
import { useTimelineStore } from '../store';

interface NotificationBellProps {
  onOpenMedia: (mediaId: string) => void;
}

export function NotificationBell({ onOpenMedia }: NotificationBellProps) {
  const {
    watchedIds,
    queueIds,
    ratings,
    setRating,
    toggleWatched,
  } = useTimelineStore();

  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const watchedSet = useMemo(() => new Set(watchedIds), [watchedIds]);

  const unratedWatched = useMemo(
    () =>
      watchedIds
        .filter((id) => !ratings[id])
        .map((id) => mediaById.get(id))
        .filter((m): m is NonNullable<typeof m> => Boolean(m))
        .slice(-5)
        .reverse(),
    [watchedIds, ratings],
  );

  const readyQueued = useMemo(() => {
    return queueIds
      .filter((id) => !watchedSet.has(id))
      .filter((id) => {
        const prereqs = prereqsByMedia.get(id)?.direct_prereq_ids ?? [];
        return prereqs.every((pid) => watchedSet.has(pid));
      })
      .map((id) => mediaById.get(id))
      .filter((m): m is NonNullable<typeof m> => Boolean(m))
      .slice(0, 4);
  }, [queueIds, watchedSet]);

  const totalCount = unratedWatched.length + readyQueued.length;
  const totalUnrated = watchedIds.filter((id) => !ratings[id]).length;

  return (
    <div className="popover-anchor" ref={wrapRef}>
      <button
        type="button"
        className={`tb-btn tb-btn-icon notif-bell-btn ${open ? 'is-active' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Notifications and reminders"
        title="Reminders & Notifications"
      >
        <Bell size={14} strokeWidth={1.8} />
        {totalCount > 0 && (
          <span className="notif-badge" aria-hidden="true">
            {totalUnrated + readyQueued.length > 9 ? '9+' : totalUnrated + readyQueued.length}
          </span>
        )}
      </button>

      {open && (
        <div className="popover-panel notif-popover" role="dialog" aria-label="Notifications">
          <div className="popover-head">
            <h2 className="popover-title">Notifications</h2>
            <span className="notif-head-count">
              {totalCount === 0 ? 'All caught up' : `${totalUnrated + readyQueued.length} pending`}
            </span>
          </div>

          {totalCount === 0 ? (
            <div className="notif-empty">
              Nothing pending right now. Check off a movie or add titles to your Queue to see reminders here.
            </div>
          ) : (
            <div className="notif-list">
              {unratedWatched.length > 0 && (
                <div className="notif-section">
                  <div className="notif-section-title">
                    Rate watched titles ({totalUnrated})
                  </div>
                  {unratedWatched.map((m) => (
                    <div key={m.id} className="notif-item">
                      <button
                        type="button"
                        className="notif-item-title"
                        onClick={() => {
                          setOpen(false);
                          onOpenMedia(m.id);
                        }}
                      >
                        {m.title}
                      </button>
                      <div className="notif-stars" aria-label={`Rate ${m.title}`}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            className="wl-star-btn"
                            onClick={() => setRating(m.id, star)}
                            aria-label={`${star} stars`}
                          >
                            <Star size={12} />
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {readyQueued.length > 0 && (
                <div className="notif-section">
                  <div className="notif-section-title">Ready in your Queue</div>
                  {readyQueued.map((m) => (
                    <div key={m.id} className="notif-item">
                      <button
                        type="button"
                        className="notif-item-title"
                        onClick={() => {
                          setOpen(false);
                          onOpenMedia(m.id);
                        }}
                      >
                        {m.title}
                      </button>
                      <button
                        type="button"
                        className="notif-mark-btn"
                        onClick={() => toggleWatched(m.id)}
                        title="Mark watched"
                      >
                        <Check size={11} strokeWidth={2.5} />
                        <span>Mark</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
// Unused export guard if needed later
void mediaRows;

import { useEffect } from 'react';
import { Bell, Star, X } from 'lucide-react';
import { useTimelineStore } from '../store';

export function ToastBar() {
  const { notification, clearNotification, setRating, ratings } = useTimelineStore();

  useEffect(() => {
    if (!notification) return;
    const ms = notification.kind === 'rate_prompt' ? 9500 : 4200;
    const timer = window.setTimeout(() => clearNotification(), ms);
    return () => window.clearTimeout(timer);
  }, [notification, clearNotification]);

  if (!notification) return null;

  const currentRating = notification.mediaId ? ratings[notification.mediaId] ?? 0 : 0;

  return (
    <div className="toast-bar-wrap" role="status" aria-live="polite">
      <div className="toast-bar">
        <span className="toast-icon" aria-hidden="true">
          {notification.kind === 'rate_prompt' ? (
            <Star size={13} strokeWidth={2} />
          ) : (
            <Bell size={13} strokeWidth={2} />
          )}
        </span>

        <span className="toast-message">{notification.message}</span>

        {notification.kind === 'rate_prompt' && notification.mediaId && (
          <div className="toast-stars" aria-label="Quick rate">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                className={`wl-star-btn ${currentRating >= star ? 'is-filled' : ''}`}
                onClick={() => {
                  setRating(notification.mediaId!, star);
                  clearNotification();
                }}
                aria-label={`Rate ${star} stars`}
              >
                <Star size={14} fill={currentRating >= star ? 'currentColor' : 'none'} />
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          className="toast-close"
          onClick={clearNotification}
          aria-label="Dismiss notification"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  );
}

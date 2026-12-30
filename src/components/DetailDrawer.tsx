import { useEffect } from 'react';
import { ArrowRight, Bookmark, Check, Clock, EyeOff, Heart, Star, X } from 'lucide-react';
import { eventsByCharacter, eventsByMedia, mediaById, mediaRows, prereqsByMedia } from '../data/loadData';
import { formatDuration, getMediaRuntime } from '../data/runtimes';
import {
  CANON_LABELS,
  SAGA_LABELS,
  STUDIO_LABELS,
  TRAVEL_TYPE_LABELS,
  TYPE_LABELS,
  formatEarth,
  formatMethod,
  formatTimelineTag,
  formatYear,
  getTravelVisualKind,
} from '../lib/format';
import { PosterImage } from './PosterCard';
import { useTimelineStore } from '../store';

interface DetailDrawerProps {
  mediaId: string | null;
  onClose: () => void;
  onJumpToMedia: (mediaId: string) => void;
  onJumpToEarth: (earthId: string) => void;
}

export function DetailDrawer({ mediaId, onClose, onJumpToMedia, onJumpToEarth }: DetailDrawerProps) {
  const {
    activeCharacter,
    setActiveCharacter,
    watchedIds,
    queueIds,
    favoriteIds,
    ratings,
    notes,
    watchedDates,
    toggleWatched,
    toggleQueue,
    toggleFavorite,
    setRating,
    setNote,
    spoilerCutoffId,
    setSpoilerCutoffId,
  } = useTimelineStore();
  const media = mediaId ? mediaById.get(mediaId) ?? null : null;
  const isWatched = media ? watchedIds.includes(media.id) : false;
  const isQueued = media ? queueIds.includes(media.id) : false;
  const isFav = media ? favoriteIds.includes(media.id) : false;
  const rating = media ? ratings[media.id] ?? 0 : 0;
  const noteText = media ? notes[media.id] ?? '' : '';
  const watchedDate = media ? watchedDates[media.id] : undefined;
  const isSpoilerCutoff = media ? spoilerCutoffId === media.id : false;
  const events = media ? eventsByMedia.get(media.id) ?? [] : [];
  const prereq = media ? prereqsByMedia.get(media.id) ?? null : null;

  useEffect(() => {
    if (!mediaId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mediaId, onClose]);

  // Connected media items sharing travelers or visited earths
  const connectedMovies = (() => {
    if (!media) return [];
    const ids = new Set<string>();
    for (const ev of events) {
      for (const name of ev.travelers) {
        for (const otherEv of eventsByCharacter.get(name) ?? []) {
          if (otherEv.media_id !== media.id) ids.add(otherEv.media_id);
        }
      }
    }
    return [...ids]
      .map((id) => mediaById.get(id))
      .filter((m): m is NonNullable<typeof m> => Boolean(m))
      .sort((a, b) => a.chronological_order - b.chronological_order)
      .slice(0, 8);
  })();

  // Neighboring titles on the same Earth (prev/next)
  const sameEarthNeighbors = (() => {
    if (!media) return { prev: null, next: null };
    const onEarth = mediaRows
      .filter((m) => m.primary_earth === media.primary_earth)
      .sort((a, b) => a.chronological_order - b.chronological_order);
    const idx = onEarth.findIndex((m) => m.id === media.id);
    return {
      prev: idx > 0 ? onEarth[idx - 1] : null,
      next: idx >= 0 && idx < onEarth.length - 1 ? onEarth[idx + 1] : null,
    };
  })();

  const isOpen = Boolean(media);

  return (
    <>
      <div
        className={`drawer-backdrop ${isOpen ? 'is-open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`detail-drawer ${isOpen ? 'is-open' : ''}`}
        aria-label={media ? `${media.title} details` : 'Story details'}
        aria-hidden={!isOpen}
      >
        <div className="drawer-header">
          <span className="drawer-kicker">
            {media ? `#${media.chronological_order} · ${TYPE_LABELS[media.type]}` : 'Details'}
          </span>
          <button type="button" className="drawer-close" onClick={onClose} aria-label="Close drawer">
            <X size={16} strokeWidth={1.8} />
          </button>
        </div>

        {media && (
          <div className="drawer-body">
            {/* Hero */}
            <div className="drawer-hero">
              <div className="drawer-poster">
                <PosterImage media={media} />
              </div>
              <div className="drawer-hero-info">
                <h2 className="drawer-title">{media.title}</h2>
                <div className="drawer-badges">
                  <span className="meta-badge">{media.release_year}</span>
                  <span className="meta-badge">
                    <Clock size={10} style={{ marginRight: 3, verticalAlign: '-1px' }} />
                    {formatDuration(getMediaRuntime(media))}
                  </span>
                  <span className={`meta-badge ${media.date_certainty}`}>
                    {media.date_certainty === 'official' ? 'Official Date' : 'Estimated'}
                  </span>
                  <span className="meta-badge">{CANON_LABELS[media.canon_status]}</span>
                </div>
                <div className="drawer-quick-actions">
                  <button
                    type="button"
                    className={`drawer-watch-btn ${isWatched ? 'is-watched' : ''}`}
                    onClick={() => toggleWatched(media.id)}
                  >
                    <Check size={13} strokeWidth={2.5} />
                    <span>{isWatched ? 'Watched' : 'Mark Watched'}</span>
                  </button>
                  <button
                    type="button"
                    className={`drawer-spoiler-btn ${isQueued ? 'is-queued' : ''}`}
                    onClick={() => toggleQueue(media.id)}
                    title="Save to Watchlist Queue"
                  >
                    <Bookmark size={12} fill={isQueued ? 'currentColor' : 'none'} />
                    <span>{isQueued ? 'Queued' : 'Queue'}</span>
                  </button>
                  <button
                    type="button"
                    className={`drawer-spoiler-btn ${isFav ? 'is-fav' : ''}`}
                    onClick={() => toggleFavorite(media.id)}
                    title="Favorite this title"
                  >
                    <Heart size={12} fill={isFav ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    type="button"
                    className={`drawer-spoiler-btn ${isSpoilerCutoff ? 'is-active' : ''}`}
                    onClick={() => setSpoilerCutoffId(isSpoilerCutoff ? null : media.id)}
                    title="Hide titles after this in Spoiler-Free Mode"
                  >
                    <EyeOff size={12} />
                  </button>
                </div>

                {/* Letterboxd-style personal rating */}
                <div className="drawer-rating-row">
                  <span className="drawer-rating-label">Your rating</span>
                  <div className="drawer-stars">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        className={`wl-star-btn ${rating >= star ? 'is-filled' : ''}`}
                        onClick={() => setRating(media.id, star)}
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star size={14} fill={rating >= star ? 'currentColor' : 'none'} />
                      </button>
                    ))}
                  </div>
                  {watchedDate && (
                    <span className="drawer-watched-date">Watched {watchedDate}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Personal Diary Note */}
            <div className="drawer-section">
              <h3 className="drawer-section-title">Personal Note / Review</h3>
              <textarea
                className="drawer-note-input"
                rows={3}
                placeholder="Write a quick thought, favorite scene, or reminder..."
                value={noteText}
                onChange={(e) => setNote(media.id, e.target.value)}
              />
            </div>

            {/* Metadata Grid */}
            <div className="meta-grid">
              <div className="meta-cell">
                <span className="meta-cell-label">In-Universe</span>
                <span className="meta-cell-val">
                  {formatTimelineTag(media.timeline_tag, media.release_year)}
                </span>
              </div>
              <div className="meta-cell">
                <span className="meta-cell-label">Studio</span>
                <span className="meta-cell-val">{STUDIO_LABELS[media.studio] ?? media.studio}</span>
              </div>
              <div className="meta-cell">
                <span className="meta-cell-label">Saga</span>
                <span className="meta-cell-val">{SAGA_LABELS[media.saga]}</span>
              </div>
              <div className="meta-cell">
                <span className="meta-cell-label">Phase</span>
                <span className="meta-cell-val">{media.phase ? `Phase ${media.phase}` : 'Unphased'}</span>
              </div>
            </div>

            {/* Direct Must-Watch Prerequisites */}
            {prereq && prereq.direct_prereq_ids.length > 0 && (
              <div className="drawer-section">
                <h3 className="drawer-section-title">
                  Must-Watch Before This ({prereq.prereq_count})
                </h3>
                {prereq.reason && (
                  <p style={{ margin: 0, fontSize: '11.5px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                    {prereq.reason}
                  </p>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  {prereq.direct_prereq_ids.map((pid) => {
                    const pm = mediaById.get(pid);
                    if (!pm) return null;
                    return (
                      <button
                        key={`prereq-${pid}`}
                        type="button"
                        className="jump-btn"
                        onClick={() => onJumpToMedia(pid)}
                      >
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: '8px' }}>
                          {pm.title}
                        </span>
                        <span className="jump-btn-sub">{pm.release_year}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Earths */}
            <div className="drawer-section">
              <h3 className="drawer-section-title">Realities</h3>
              <div className="earth-pills">
                <button
                  type="button"
                  className={`earth-pill-btn ${
                    media.primary_earth === 'tva' ? 'is-tva' : media.primary_earth === 'void' ? 'is-void' : ''
                  }`}
                  onClick={() => onJumpToEarth(media.primary_earth)}
                >
                  <span>Primary: {formatEarth(media.primary_earth)}</span>
                </button>

                {media.earths_visited
                  .filter((e) => e !== media.primary_earth)
                  .map((earth) => (
                    <button
                      key={`visit-${earth}`}
                      type="button"
                      className={`earth-pill-btn ${
                        earth === 'tva' ? 'is-tva' : earth === 'void' ? 'is-void' : ''
                      }`}
                      onClick={() => onJumpToEarth(earth)}
                    >
                      <span>Visited: {formatEarth(earth)}</span>
                    </button>
                  ))}

                {media.post_credits_earth && media.post_credits_earth !== media.primary_earth && (
                  <button
                    type="button"
                    className="earth-pill-btn"
                    onClick={() => onJumpToEarth(media.post_credits_earth)}
                  >
                    <span>Post-credits: {formatEarth(media.post_credits_earth)}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Travel Events */}
            <div className="drawer-section">
              <h3 className="drawer-section-title">
                Travel Events ({events.length})
              </h3>

              {events.length === 0 ? (
                <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)' }}>
                  No recorded time or multiverse jumps in this entry.
                </p>
              ) : (
                <div className="travel-list">
                  {events.map((ev) => {
                    const visualKind = getTravelVisualKind(ev);
                    const tagText = ev.is_post_credits
                      ? `Post-Credits · ${TRAVEL_TYPE_LABELS[ev.travel_type]}`
                      : TRAVEL_TYPE_LABELS[ev.travel_type];

                    return (
                      <div key={ev.event_id} className="travel-card">
                        <div className="travel-card-top">
                          <span className={`travel-type-tag ${visualKind}`}>{tagText}</span>
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: '10px',
                              color: 'var(--text-faint)',
                            }}
                          >
                            {ev.event_id}
                          </span>
                        </div>

                        <div className="travel-route">
                          <span>
                            {formatEarth(ev.origin_earth)}{' '}
                            <span className="travel-year-sub">({formatYear(ev.origin_year)})</span>
                          </span>
                          <ArrowRight size={12} strokeWidth={2} color="#71717A" />
                          <span>
                            {formatEarth(ev.destination_earth)}{' '}
                            <span className="travel-year-sub">({formatYear(ev.destination_year)})</span>
                          </span>
                        </div>

                        <div className="travel-method">Method: {formatMethod(ev.method)}</div>

                        <div className="traveler-pills">
                          {ev.travelers.map((name) => {
                            const isActive = activeCharacter === name;
                            return (
                              <button
                                key={`${ev.event_id}-${name}`}
                                type="button"
                                className={`traveler-pill ${isActive ? 'is-active' : ''}`}
                                onClick={() => setActiveCharacter(isActive ? null : name)}
                                title={`Highlight all jumps by ${name}`}
                              >
                                {name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Connected Stories via Shared Travelers */}
            {connectedMovies.length > 0 && (
              <div className="drawer-section">
                <h3 className="drawer-section-title">Connected via Travelers</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {connectedMovies.map((m) => (
                    <button
                      key={`conn-${m.id}`}
                      type="button"
                      className="jump-btn"
                      onClick={() => onJumpToMedia(m.id)}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: '8px' }}>
                        {m.title}
                      </span>
                      <span className="jump-btn-sub">{formatEarth(m.primary_earth)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Same-Earth Prev / Next Navigation */}
            {(sameEarthNeighbors.prev || sameEarthNeighbors.next) && (
              <div className="drawer-section">
                <h3 className="drawer-section-title">On {formatEarth(media.primary_earth)}</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {sameEarthNeighbors.prev && (
                    <button
                      type="button"
                      className="jump-btn"
                      onClick={() => onJumpToMedia(sameEarthNeighbors.prev!.id)}
                    >
                      <span>← {sameEarthNeighbors.prev.title}</span>
                      <span className="jump-btn-sub">{sameEarthNeighbors.prev.release_year}</span>
                    </button>
                  )}
                  {sameEarthNeighbors.next && (
                    <button
                      type="button"
                      className="jump-btn"
                      onClick={() => onJumpToMedia(sameEarthNeighbors.next!.id)}
                    >
                      <span>{sameEarthNeighbors.next.title} →</span>
                      <span className="jump-btn-sub">{sameEarthNeighbors.next.release_year}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </aside>
    </>
  );
}

import { useState } from 'react';
import { Check, EyeOff } from 'lucide-react';
import type { MediaRow } from '../data/types';
import { formatShortCardYear, formatShortTitle } from '../lib/format';
import type { CardMode } from '../lib/timelineLayout';

interface PosterImageProps {
  media: MediaRow;
  className?: string;
  showVisitedChip?: boolean;
  isCompact?: boolean;
}

export function PosterImage({
  media,
  className = 'poster-img',
  showVisitedChip = false,
  isCompact = false,
}: PosterImageProps) {
  const [failed, setFailed] = useState(false);
  const [isLandscape, setIsLandscape] = useState(false);
  const showFallback = !media.poster_url || failed;

  return (
    <>
      {showFallback ? (
        <div
          className={`poster-fallback ${isCompact ? 'is-compact' : ''}`}
          aria-label={media.title}
        >
          {!isCompact && (
            <span className="poster-fallback-tag">
              {media.type === 'series'
                ? 'Series'
                : media.type === 'short'
                  ? 'Short'
                  : media.type === 'special'
                    ? 'Special'
                    : 'Film'}
            </span>
          )}
          <span className="poster-fallback-title">
            {isCompact ? media.title.slice(0, 2).toUpperCase() : media.title}
          </span>
          {!isCompact && <span className="poster-fallback-year">{media.release_year}</span>}
        </div>
      ) : (
        <img
          src={media.poster_url}
          alt={media.title}
          className={`${className} ${isLandscape ? 'is-logo-fit' : ''}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={(e) => {
            const img = e.currentTarget;
            if (img.naturalWidth > img.naturalHeight * 1.12) setIsLandscape(true);
          }}
          onError={() => setFailed(true)}
          draggable={false}
        />
      )}
      {showVisitedChip && !isCompact && <span className="void-visited-chip">In Void</span>}
    </>
  );
}

interface PosterCardProps {
  media: MediaRow;
  x: number;
  top: number;
  width: number;
  height: number;
  mode: CardMode;
  isTva?: boolean;
  isVoid?: boolean;
  isSelected: boolean;
  isPulsing?: boolean;
  isDimmed: boolean;
  isFilteredOut: boolean;
  isWatched?: boolean;
  isSpoilerHidden?: boolean;
  onToggleWatched?: (mediaId: string) => void;
  overviewLabel?: string;
  overviewLabelRow?: 'top' | 'bottom' | 'top-far' | 'bottom-far' | null;
  onSelect: (mediaId: string) => void;
  onHover: (mediaId: string | null) => void;
}

export function PosterCard({
  media,
  x,
  top,
  width,
  height,
  mode,
  isTva = false,
  isVoid = false,
  isSelected,
  isPulsing = false,
  isDimmed,
  isFilteredOut,
  isWatched = false,
  isSpoilerHidden = false,
  onToggleWatched,
  overviewLabel,
  overviewLabelRow = null,
  onSelect,
  onHover,
}: PosterCardProps) {
  const shortTitle = formatShortTitle(media.title);
  const yearText = isVoid ? 'In Void' : formatShortCardYear(media);

  const classes = [
    'poster-card',
    mode === 'dot' ? 'is-dot-card' : mode === 'compact' ? 'is-compact-card' : 'is-vertical-card',
    isTva && 'is-tva-card',
    isVoid && 'is-void-card',
    isSelected && 'is-selected',
    isPulsing && 'is-pulsing',
    isDimmed && 'is-dimmed',
    isFilteredOut && 'is-filtered-out',
    isWatched && 'is-watched',
    isSpoilerHidden && 'is-spoiler-hidden',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={classes}
      style={{
        left: `${x}px`,
        top: `${top}px`,
        width: `${width}px`,
        height: mode === 'vertical' ? undefined : `${height}px`,
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(media.id);
      }}
      onMouseEnter={() => onHover(media.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(media.id)}
      onBlur={() => onHover(null)}
      title={`${media.title} (${media.release_year})`}
      aria-label={`${media.title} (${media.release_year})`}
      data-media-id={media.id}
    >
      {mode === 'dot' ? (
        <>
          <span
            className={`overview-dot ${media.has_multiverse_travel ? 'has-multi' : media.has_time_travel ? 'has-time' : ''} ${media.type === 'movie' ? 'is-movie' : 'is-series'} ${overviewLabel ? 'is-anchor' : ''} ${isWatched ? 'is-watched-dot' : ''}`}
            aria-hidden="true"
          />
          {overviewLabel && overviewLabelRow && (
            <span className={`overview-anchor-label is-${overviewLabelRow}`} aria-hidden="true">
              {overviewLabel}
            </span>
          )}
        </>
      ) : mode === 'compact' ? (
        <div className="compact-card-inner">
          <div className="compact-thumb">
            <PosterImage media={media} isCompact />
          </div>
          <div className="compact-meta">
            <span className="compact-title">{shortTitle}</span>
            <span className="compact-year">{yearText}</span>
          </div>
          {onToggleWatched && (
            <span
              role="checkbox"
              aria-checked={isWatched}
              aria-label={isWatched ? `Mark ${media.title} unwatched` : `Mark ${media.title} watched`}
              className={`card-watch-btn is-compact ${isWatched ? 'is-checked' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                onToggleWatched(media.id);
              }}
            >
              <Check size={10} strokeWidth={3} />
            </span>
          )}
        </div>
      ) : (
        <>
          <div className="poster-frame">
            <PosterImage media={media} showVisitedChip={isVoid} />
            {isSpoilerHidden && (
              <div className="spoiler-card-mask" aria-hidden="true">
                <EyeOff size={15} />
                <span>Spoiler</span>
              </div>
            )}
            {onToggleWatched && (
              <span
                role="checkbox"
                aria-checked={isWatched}
                aria-label={isWatched ? `Mark ${media.title} unwatched` : `Mark ${media.title} watched`}
                className={`card-watch-btn ${isWatched ? 'is-checked' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleWatched(media.id);
                }}
              >
                <Check size={11} strokeWidth={3} />
              </span>
            )}
          </div>
          <div className="poster-caption">
            <span className="poster-title">{shortTitle}</span>
            <span className="poster-year">{yearText}</span>
          </div>
        </>
      )}
    </button>
  );
}

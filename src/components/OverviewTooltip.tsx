import type { MediaRow } from '../data/types';
import { eventsByMedia, prereqsByMedia } from '../data/loadData';
import { formatEarth, formatShortCardYear, formatShortTitle } from '../lib/format';
import { PosterImage } from './PosterCard';

interface OverviewTooltipProps {
  media: MediaRow;
  x: number;
  y: number;
}

export function OverviewTooltip({ media, x, y }: OverviewTooltipProps) {
  const evCount = eventsByMedia.get(media.id)?.length ?? 0;
  const prereq = prereqsByMedia.get(media.id);
  const prCount = prereq?.prereq_count ?? 0;
  const prereqNames = prereq?.direct_prereq_titles.map(formatShortTitle) ?? [];

  // Keep tooltip cleanly inside viewport bounds
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
  const cardW = 248;
  const cardH = prereqNames.length > 0 ? 108 : 88;
  const left = x + 16 + cardW > vw ? x - cardW - 14 : x + 16;
  const top = Math.max(12, Math.min(vh - cardH - 12, y - cardH / 2));

  return (
    <div
      className="overview-tooltip"
      style={{ left: `${left}px`, top: `${top}px`, width: `${cardW}px` }}
      aria-hidden="true"
    >
      <div className="overview-tooltip-poster">
        <PosterImage media={media} isCompact />
      </div>
      <div className="overview-tooltip-info">
        <span className="overview-tooltip-title">{media.title}</span>
        <span className="overview-tooltip-meta">
          {formatShortCardYear(media)} · {formatEarth(media.primary_earth)}
        </span>
        {(evCount > 0 || prCount > 0) && (
          <span className="overview-tooltip-tags">
            {evCount > 0 ? `${evCount} ${evCount === 1 ? 'jump' : 'jumps'}` : ''}
            {evCount > 0 && prCount > 0 ? ' · ' : ''}
            {prCount > 0 ? `${prCount} prereq${prCount === 1 ? '' : 's'}` : ''}
          </span>
        )}
        {prereqNames.length > 0 && (
          <span className="overview-tooltip-prereqs">
            Watch first: {prereqNames.join(', ')}
          </span>
        )}
      </div>
    </div>
  );
}

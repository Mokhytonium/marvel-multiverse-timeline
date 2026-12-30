import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import { mediaById } from '../data/loadData';
import { formatEarth } from '../lib/format';

export interface TourStop {
  mediaId: string;
  headline: string;
  note: string;
}

export const STORY_TOUR_STOPS: TourStop[] = [
  {
    mediaId: 'mcu-003',
    headline: '1 · Where It All Began',
    note: 'Iron Man (2008) launched Earth-616 and the Infinity Saga — the trunk line everything else branches from.',
  },
  {
    mediaId: 'mcu-007',
    headline: '2 · First Crossover',
    note: 'The Avengers (2012) united solo heroes for the first time, setting up the Battle of New York revisited later in Endgame.',
  },
  {
    mediaId: 'mcu-022',
    headline: '3 · The Time Heist',
    note: 'Avengers: Endgame (2019) cracked open branch realities across 1945, 1970, 2012, 2013, and 2014.',
  },
  {
    mediaId: 'mcu-dplus-loki-001',
    headline: '4 · Outside Time: The TVA',
    note: 'Loki escapes in 2012 and enters the TVA — outside normal calendar years — leading to the Void and the Multiverse breaking open.',
  },
  {
    mediaId: 'mcu-027',
    headline: '5 · Sony Realities Collide',
    note: 'Spider-Man: No Way Home pulls heroes and villains from Earth-96283 (Tobey), Earth-120703 (Andrew), and Earth-688 (Venom).',
  },
  {
    mediaId: 'mcu-028',
    headline: '6 · Incursions & Dreamwalking',
    note: 'Doctor Strange traverses Earth-838, the Gap Junction, and Sinister Strange’s decaying world.',
  },
  {
    mediaId: 'mcu-039',
    headline: '7 · Convergence: Battleworld',
    note: 'Avengers: Doomsday collides Earth-616, Earth-828, Earth-10005, and Yggdrasil into Battleworld.',
  },
];

interface StoryTourOverlayProps {
  onJumpToMedia: (mediaId: string) => void;
  onOpenDetails: (mediaId: string) => void;
  onClose: () => void;
}

export function StoryTourOverlay({
  onJumpToMedia,
  onOpenDetails,
  onClose,
}: StoryTourOverlayProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const stop = STORY_TOUR_STOPS[stepIdx];
  const media = mediaById.get(stop.mediaId);

  useEffect(() => {
    onJumpToMedia(stop.mediaId);
  }, [stop.mediaId, onJumpToMedia]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev + 1 >= STORY_TOUR_STOPS.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') setStepIdx((i) => Math.min(STORY_TOUR_STOPS.length - 1, i + 1));
      else if (e.key === 'ArrowLeft') setStepIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="tour-overlay" role="dialog" aria-label="Guided Story Tour">
      <div className="tour-top">
        <span className="tour-kicker">
          GUIDED TOUR · {stepIdx + 1} / {STORY_TOUR_STOPS.length}
        </span>
        <button type="button" className="tour-close" onClick={onClose} aria-label="Exit tour">
          <X size={14} />
        </button>
      </div>

      <h3 className="tour-title">{stop.headline}</h3>
      {media && (
        <div className="tour-meta">
          {media.title} · {media.release_year} · {formatEarth(media.primary_earth)}
        </div>
      )}
      <p className="tour-note">{stop.note}</p>

      <div className="tour-progress">
        {STORY_TOUR_STOPS.map((s, idx) => (
          <button
            key={s.mediaId}
            type="button"
            className={`tour-dot ${idx === stepIdx ? 'is-active' : idx < stepIdx ? 'is-done' : ''}`}
            onClick={() => setStepIdx(idx)}
            aria-label={`Go to stop ${idx + 1}`}
          />
        ))}
      </div>

      <div className="tour-actions">
        <button
          type="button"
          className="tour-btn"
          disabled={stepIdx === 0}
          onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
        >
          <ChevronLeft size={14} />
          <span>Prev</span>
        </button>

        <button
          type="button"
          className="tour-btn"
          onClick={() => setIsPlaying((p) => !p)}
        >
          {isPlaying ? <Pause size={13} /> : <Play size={13} />}
          <span>{isPlaying ? 'Pause' : 'Auto'}</span>
        </button>

        <button
          type="button"
          className="tour-btn"
          onClick={() => onOpenDetails(stop.mediaId)}
        >
          Inspect
        </button>

        <button
          type="button"
          className="tour-btn is-primary"
          onClick={() => {
            if (stepIdx + 1 >= STORY_TOUR_STOPS.length) onClose();
            else setStepIdx((i) => i + 1);
          }}
        >
          <span>{stepIdx + 1 >= STORY_TOUR_STOPS.length ? 'Finish' : 'Next'}</span>
          {stepIdx + 1 < STORY_TOUR_STOPS.length && <ChevronRight size={14} />}
        </button>
      </div>
    </div>
  );
}

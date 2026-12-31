import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Pause, Play, X } from 'lucide-react';
import type { AppViewMode } from '../store';

export interface OnboardingStep {
  id: string;
  target: string; // matches [data-tour="..."]
  view: AppViewMode;
  title: string;
  body: string;
  durationMs: number;
}

const TOUR_STEPS: OnboardingStep[] = [
  {
    id: 'switcher',
    target: '[data-tour="view-switcher"]',
    view: 'watchlist',
    title: 'Watchlist & Timeline',
    body: 'Switch anytime between your personal Watchlist tracker and the interactive 2D Multiverse Timeline.',
    durationMs: 5000,
  },
  {
    id: 'recs',
    target: '[data-tour="recs"]',
    view: 'watchlist',
    title: 'Smart Recommendations',
    body: 'Personalized picks ranked from your watched history, ratings, and queue. Click More to browse fresh suggestions.',
    durationMs: 5000,
  },
  {
    id: 'grid',
    target: '[data-tour="grid"]',
    view: 'watchlist',
    title: 'Track, Rate & Review',
    body: 'Mark titles watched, add to queue, or save favorites. Click any poster to rate 1–5★ and write personal notes.',
    durationMs: 5000,
  },
  {
    id: 'csv',
    target: '[data-tour="csv-backup"]',
    view: 'watchlist',
    title: 'Private CSV Backup',
    body: 'All progress stays locally in your browser. Export or import all 122 titles—dates, ratings, and notes—as CSV anytime.',
    durationMs: 5000,
  },
  {
    id: 'bell',
    target: '[data-tour="bell-theme"]',
    view: 'watchlist',
    title: 'Reminders & Dark Mode',
    body: 'The bell tracks unrated watched titles and unlocked queue items. Toggle Light or Dark mode right beside it.',
    durationMs: 5000,
  },
  {
    id: 'timeline',
    target: '[data-tour="timeline-canvas"]',
    view: 'timeline',
    title: '2D Multiverse Atlas',
    body: 'Scroll horizontally across 14 realities and 65 verified travel jumps. Click any poster to explore its Connection Focus Map.',
    durationMs: 5000,
  },
];

interface OnboardingTourProps {
  activeView: AppViewMode;
  onChangeView: (view: AppViewMode) => void;
  onFinish: () => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const CARD_WIDTH = 340;
const CARD_EST_HEIGHT = 176;
const PAD = 8;

export function OnboardingTour({ activeView, onChangeView, onFinish }: OnboardingTourProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [rect, setRect] = useState<SpotlightRect | null>(null);
  const startViewRef = useRef<AppViewMode>(activeView);

  const step = TOUR_STEPS[stepIdx];
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  // Ensure the target view for the current step is active
  useEffect(() => {
    if (activeView !== step.view) {
      onChangeView(step.view);
    }
  }, [step.view, activeView, onChangeView]);

  const measureTarget = useCallback(() => {
    const el = document.querySelector(step.target) as HTMLElement | null;
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) {
      setRect(null);
      return;
    }
    // Clamp tall targets (like the poster grid or timeline) so the spotlight stays clean
    const clampedH = Math.min(r.height, window.innerHeight * 0.56);
    setRect({
      top: Math.max(6, r.top - PAD),
      left: Math.max(6, r.left - PAD),
      width: Math.min(window.innerWidth - 12, r.width + PAD * 2),
      height: Math.min(window.innerHeight - 12, clampedH + PAD * 2),
    });
  }, [step.target]);

  useLayoutEffect(() => {
    measureTarget();
    const t1 = window.setTimeout(measureTarget, 80);
    const t2 = window.setTimeout(measureTarget, 220);
    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [measureTarget, activeView]);

  const handleClose = useCallback(() => {
    if (activeView !== startViewRef.current) {
      onChangeView(startViewRef.current);
    }
    onFinish();
  }, [activeView, onChangeView, onFinish]);

  const goTo = useCallback((nextIdx: number) => {
    setStepIdx(nextIdx);
    setProgress(0);
  }, []);

  // Gentle auto-advance (~5s per step = 30s total tour)
  useEffect(() => {
    if (isPaused) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const pct = Math.min(1, (now - start) / step.durationMs);
      setProgress(pct);
      if (pct >= 1) {
        if (isLast) {
          handleClose();
        } else {
          goTo(stepIdx + 1);
        }
        return;
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [stepIdx, step.durationMs, isPaused, isLast, handleClose, goTo]);

  // Keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        setIsPaused(true);
        if (isLast) handleClose();
        else goTo(stepIdx + 1);
      } else if (e.key === 'ArrowLeft' && stepIdx > 0) {
        e.preventDefault();
        setIsPaused(true);
        goTo(stepIdx - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleClose, goTo, isLast, stepIdx]);

  // Compute smart card placement near spotlight without clipping off-screen
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const cardWidth = Math.min(CARD_WIDTH, vw - 24);
  let cardTop = Math.round(vh / 2 - CARD_EST_HEIGHT / 2);
  let cardLeft = Math.round(vw / 2 - cardWidth / 2);

  if (rect && vw >= 640) {
    const spaceBelow = vh - (rect.top + rect.height);
    const spaceAbove = rect.top;
    if (spaceBelow >= CARD_EST_HEIGHT + 20) {
      cardTop = rect.top + rect.height + 14;
    } else if (spaceAbove >= CARD_EST_HEIGHT + 20) {
      cardTop = rect.top - CARD_EST_HEIGHT - 14;
    } else {
      cardTop = Math.max(16, Math.min(vh - CARD_EST_HEIGHT - 20, rect.top + 24));
    }
    cardLeft = Math.max(16, Math.min(vw - cardWidth - 16, rect.left + rect.width / 2 - cardWidth / 2));
  } else if (vw < 640) {
    cardTop = vh - CARD_EST_HEIGHT - 20;
  }

  return (
    <div
      className="onboard-layer"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick tour step ${stepIdx + 1} of ${TOUR_STEPS.length}: ${step.title}`}
    >
      {/* Click outside skips the tour */}
      <div className="onboard-backdrop" onClick={handleClose} />

      {rect && (
        <div
          className="onboard-spotlight"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
          }}
        />
      )}

      <div
        className="onboard-card"
        style={{ top: cardTop, left: cardLeft, width: cardWidth }}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div className="onboard-progress-track" aria-hidden="true">
          <div
            className="onboard-progress-fill"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>

        <div className="onboard-card-head">
          <span className="onboard-step-label">
            QUICK TOUR · {stepIdx + 1}/{TOUR_STEPS.length}
          </span>
          <div className="onboard-head-actions">
            <button
              type="button"
              className="onboard-icon-btn"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? 'Resume auto-advance' : 'Pause auto-advance'}
              title={isPaused ? 'Resume' : 'Pause'}
            >
              {isPaused ? <Play size={12} /> : <Pause size={12} />}
            </button>
            <button
              type="button"
              className="onboard-icon-btn"
              onClick={handleClose}
              aria-label="Skip tour"
              title="Skip tour (Esc)"
            >
              <X size={13} />
            </button>
          </div>
        </div>

        <h3 className="onboard-title">{step.title}</h3>
        <p className="onboard-body">{step.body}</p>

        <div className="onboard-footer">
          <div className="onboard-dots" aria-hidden="true">
            {TOUR_STEPS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={`onboard-dot ${i === stepIdx ? 'is-active' : i < stepIdx ? 'is-done' : ''}`}
                onClick={() => {
                  setIsPaused(true);
                  goTo(i);
                }}
                tabIndex={-1}
              />
            ))}
          </div>

          <div className="onboard-nav-btns">
            {stepIdx > 0 ? (
              <button
                type="button"
                className="onboard-btn"
                onClick={() => {
                  setIsPaused(true);
                  goTo(stepIdx - 1);
                }}
              >
                <ArrowLeft size={12} />
                <span>Back</span>
              </button>
            ) : (
              <button type="button" className="onboard-btn onboard-skip" onClick={handleClose}>
                Skip
              </button>
            )}
            <button
              type="button"
              className="onboard-btn is-primary"
              onClick={() => {
                setIsPaused(true);
                if (isLast) handleClose();
                else goTo(stepIdx + 1);
              }}
            >
              <span>{isLast ? 'Done' : 'Next'}</span>
              {isLast ? <Check size={12} /> : <ArrowRight size={12} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

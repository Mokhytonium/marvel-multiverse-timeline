import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { formatShortTitle } from '../lib/format';

interface SearchStepperProps {
  label: string;
  currentIndex: number;
  totalCount: number;
  currentTitle: string;
  onPrev: () => void;
  onNext: () => void;
  onOpenCurrent: () => void;
  onClose: () => void;
}

export function SearchStepper({
  label,
  currentIndex,
  totalCount,
  currentTitle,
  onPrev,
  onNext,
  onOpenCurrent,
  onClose,
}: SearchStepperProps) {
  if (totalCount === 0) return null;

  return (
    <div className="search-stepper" role="region" aria-label="Search match navigator">
      <div className="stepper-meta">
        <span className="stepper-count">
          {currentIndex + 1} / {totalCount}
        </span>
        <span className="stepper-label" title={label}>
          {label}
        </span>
      </div>

      <span className="conn-sep" aria-hidden="true" />

      <button
        type="button"
        className="stepper-current-btn"
        onClick={onOpenCurrent}
        title={`Open ${currentTitle}`}
      >
        {formatShortTitle(currentTitle)}
      </button>

      <div className="stepper-btns">
        <button
          type="button"
          className="stepper-icon-btn"
          onClick={onPrev}
          aria-label="Previous match"
          title="Previous match"
        >
          <ChevronLeft size={15} strokeWidth={2.2} />
        </button>
        <button
          type="button"
          className="stepper-icon-btn"
          onClick={onNext}
          aria-label="Next match"
          title="Next match"
        >
          <ChevronRight size={15} strokeWidth={2.2} />
        </button>
        <button
          type="button"
          className="stepper-icon-btn"
          onClick={onClose}
          aria-label="Clear search navigator"
          title="Close"
        >
          <X size={13} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}

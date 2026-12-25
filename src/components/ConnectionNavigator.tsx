import { ArrowLeft, ArrowRight, LocateFixed } from 'lucide-react';
import type { ArcLayout } from '../lib/timelineLayout';
import { formatShortTitle } from '../lib/format';

export interface ConnectionJumpItem {
  key: string;
  mediaId: string | null;
  label: string;
  x: number;
  kind: ArcLayout['kind'];
  direction: 'left' | 'right' | 'in-view';
  isOffMap: boolean;
}

interface ConnectionNavigatorProps {
  selectedTitle: string;
  selectedX: number;
  selectedInView: boolean;
  items: ConnectionJumpItem[];
  onGlideTo: (x: number, mediaId: string | null) => void;
}

const DOT_COLORS: Record<ArcLayout['kind'], string> = {
  multiverse: '#2563EB',
  time: '#D97706',
  both: '#2563EB',
  post_credits: '#7C3AED',
  prerequisite: '#059669',
};

export function ConnectionNavigator({
  selectedTitle,
  selectedX,
  selectedInView,
  items,
  onGlideTo,
}: ConnectionNavigatorProps) {
  if (items.length === 0) return null;

  return (
    <div className="conn-nav" role="region" aria-label="Connected movies navigator">
      <button
        type="button"
        className={`conn-origin-btn ${!selectedInView ? 'is-offscreen' : ''}`}
        onClick={() => onGlideTo(selectedX, null)}
        title={`Jump back to ${selectedTitle}`}
      >
        <LocateFixed size={12} strokeWidth={2} />
        <span>{formatShortTitle(selectedTitle)}</span>
      </button>

      <span className="conn-sep" aria-hidden="true" />

      <div className="conn-list">
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`conn-chip ${item.isOffMap ? 'is-offmap' : ''}`}
            disabled={item.isOffMap}
            onClick={() => !item.isOffMap && onGlideTo(item.x, item.mediaId)}
            title={item.isOffMap ? `Off-map destination: ${item.label}` : `Glide to ${item.label}`}
          >
            <span
              className="conn-dot"
              style={{ background: DOT_COLORS[item.kind] }}
              aria-hidden="true"
            />
            {item.direction === 'left' && !item.isOffMap && (
              <ArrowLeft size={10} strokeWidth={2.2} className="conn-arrow" />
            )}
            <span className="conn-chip-label">{item.label}</span>
            {item.direction === 'right' && !item.isOffMap && (
              <ArrowRight size={10} strokeWidth={2.2} className="conn-arrow" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

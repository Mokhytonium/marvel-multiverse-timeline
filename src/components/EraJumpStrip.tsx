import { X } from 'lucide-react';
import { ERA_JUMPS } from '../lib/timelineLayout';
import { useTimelineStore } from '../store';

interface EraJumpStripProps {
  activeEraId: string | null;
  onJumpEra: (eraId: string) => void;
  matchCount: number;
  totalCount: number;
  hasActiveQuery: boolean;
  activeCharacterEventCount: number;
}

export function EraJumpStrip({
  activeEraId,
  onJumpEra,
  matchCount,
  totalCount,
  hasActiveQuery,
  activeCharacterEventCount,
}: EraJumpStripProps) {
  const { activeCharacter, setActiveCharacter } = useTimelineStore();

  return (
    <nav className="era-strip" aria-label="Era jump links">
      <div className="era-pills">
        <span className="era-label">Era</span>
        {ERA_JUMPS.map((era) => (
          <button
            key={era.id}
            type="button"
            className={`era-pill ${activeEraId === era.id ? 'is-active' : ''}`}
            onClick={() => onJumpEra(era.id)}
          >
            {era.label}
          </button>
        ))}
      </div>

      <div className="era-status">
        {activeCharacter && (
          <span className="char-focus-chip">
            <span>
              {activeCharacter} ({activeCharacterEventCount}{' '}
              {activeCharacterEventCount === 1 ? 'jump' : 'jumps'})
            </span>
            <button
              type="button"
              onClick={() => setActiveCharacter(null)}
              aria-label="Clear character focus"
              title="Clear character focus"
            >
              <X size={11} strokeWidth={2.2} />
            </button>
          </span>
        )}
        {hasActiveQuery && (
          <span>
            Showing <strong>{matchCount}</strong> of {totalCount}
          </span>
        )}
      </div>
    </nav>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, User } from 'lucide-react';
import {
  allCatalogCharacters,
  charactersByMedia,
  eventsByMedia,
  mediaByCharacter,
  mediaRows,
  prereqsByMedia,
} from '../data/loadData';
import { formatEarth, formatShortCardYear } from '../lib/format';
import { PosterImage } from './PosterCard';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onPickMedia: (mediaId: string) => void;
  onPickCharacter: (name: string) => void;
}

type ResultItem =
  | { kind: 'media'; key: string; mediaId: string; title: string; subtitle: string; badge: string }
  | { kind: 'character'; key: string; name: string; count: number };

export function CommandPalette({
  isOpen,
  onClose,
  onPickMedia,
  onPickCharacter,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isOpen]);

  const results = useMemo<ResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: ResultItem[] = [];

    if (!q) {
      const featured = [
        'mcu-039',
        'mcu-022',
        'mcu-021',
        'mcu-027',
        'mcu-028',
        'mcu-034',
        'mcu-dplus-loki-001',
        'mcu-dplus-wv-001',
      ];
      for (const id of featured) {
        const m = mediaRows.find((r) => r.id === id);
        if (!m) continue;
        const jumps = eventsByMedia.get(id)?.length ?? 0;
        const prereqs = prereqsByMedia.get(id)?.prereq_count ?? 0;
        list.push({
          kind: 'media',
          key: `m-${id}`,
          mediaId: id,
          title: m.title,
          subtitle: `${formatShortCardYear(m)} · ${formatEarth(m.primary_earth)}`,
          badge:
            jumps > 0
              ? `${jumps} ${jumps === 1 ? 'jump' : 'jumps'}`
              : prereqs > 0
                ? `${prereqs} ${prereqs === 1 ? 'prereq' : 'prereqs'}`
                : m.type,
        });
      }
      return list;
    }

    // Search ALL 577 characters from marvel_characters.csv!
    const charHits = allCatalogCharacters
      .filter((name) => name.toLowerCase().includes(q))
      .sort((a, b) => {
        const aStarts = a.toLowerCase().startsWith(q) ? 0 : 1;
        const bStarts = b.toLowerCase().startsWith(q) ? 0 : 1;
        return (
          aStarts - bStarts ||
          (mediaByCharacter.get(b)?.length ?? 0) - (mediaByCharacter.get(a)?.length ?? 0)
        );
      })
      .slice(0, 5)
      .map((name): ResultItem => ({
        kind: 'character',
        key: `c-${name}`,
        name,
        count: mediaByCharacter.get(name)?.length ?? 0,
      }));

    const mediaHits = mediaRows
      .filter((m) => {
        if (m.title.toLowerCase().includes(q)) return true;
        if (m.primary_earth.toLowerCase().includes(q)) return true;
        const chars = charactersByMedia.get(m.id) ?? [];
        return chars.some((c) => c.toLowerCase().includes(q));
      })
      .sort((a, b) => {
        const aTitle = a.title.toLowerCase().includes(q) ? 0 : 1;
        const bTitle = b.title.toLowerCase().includes(q) ? 0 : 1;
        return aTitle - bTitle || a.chronological_order - b.chronological_order;
      })
      .slice(0, 7)
      .map((m): ResultItem => {
        const jumps = eventsByMedia.get(m.id)?.length ?? 0;
        const prereqs = prereqsByMedia.get(m.id)?.prereq_count ?? 0;
        return {
          kind: 'media',
          key: `m-${m.id}`,
          mediaId: m.id,
          title: m.title,
          subtitle: `${formatShortCardYear(m)} · ${formatEarth(m.primary_earth)}`,
          badge:
            jumps > 0
              ? `${jumps} ${jumps === 1 ? 'jump' : 'jumps'}`
              : prereqs > 0
                ? `${prereqs} ${prereqs === 1 ? 'prereq' : 'prereqs'}`
                : m.type,
        };
      });

    return [...charHits, ...mediaHits];
  }, [query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const chooseItem = (item: ResultItem) => {
    if (item.kind === 'media') onPickMedia(item.mediaId);
    else onPickCharacter(item.name);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="cmd-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Quick search"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cmd-shell">
        <div className="cmd-input-row">
          <Search size={15} strokeWidth={1.9} className="cmd-search-icon" />
          <input
            ref={inputRef}
            type="text"
            className="cmd-input"
            placeholder="Search movie, series, Earth, or any character..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((i) => Math.min(results.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && results[activeIndex]) {
                e.preventDefault();
                chooseItem(results[activeIndex]);
              }
            }}
          />
          <kbd className="cmd-kbd">Esc</kbd>
        </div>

        <div className="cmd-results">
          {results.length === 0 ? (
            <div className="cmd-empty">No matches for “{query}”</div>
          ) : (
            results.map((item, idx) => {
              const isActive = idx === activeIndex;
              if (item.kind === 'character') {
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`cmd-row ${isActive ? 'is-active' : ''}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => chooseItem(item)}
                  >
                    <span className="cmd-char-icon" aria-hidden="true">
                      <User size={13} strokeWidth={2} />
                    </span>
                    <div className="cmd-row-info">
                      <span className="cmd-row-title">{item.name}</span>
                      <span className="cmd-row-sub">
                        Appears in {item.count} {item.count === 1 ? 'title' : 'titles'} · Step through with Prev / Next
                      </span>
                    </div>
                    <ArrowRight size={13} strokeWidth={1.8} className="cmd-row-arrow" />
                  </button>
                );
              }

              const media = mediaRows.find((r) => r.id === item.mediaId)!;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`cmd-row ${isActive ? 'is-active' : ''}`}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => chooseItem(item)}
                >
                  <div className="cmd-poster">
                    <PosterImage media={media} isCompact />
                  </div>
                  <div className="cmd-row-info">
                    <span className="cmd-row-title">{item.title}</span>
                    <span className="cmd-row-sub">{item.subtitle}</span>
                  </div>
                  <span className="cmd-row-badge">{item.badge}</span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

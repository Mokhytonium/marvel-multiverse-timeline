import Papa from 'papaparse';
import type { MediaRow } from '../data/types';
import type { PersistedSlice } from '../store';

export interface WatchlistCsvRow {
  id: string;
  title: string;
  watched: string;
  watched_date: string;
  queued: string;
  favorite: string;
  rating: string;
  note: string;
}

/**
 * Exports the entire 122-title watchlist state (watched, watched_date, queued,
 * favorite, rating, personal note) as a standard RFC-4180 CSV string.
 */
export function exportWatchlistToCsv(
  mediaRows: MediaRow[],
  state: Pick<PersistedSlice, 'watchedIds' | 'queueIds' | 'favoriteIds' | 'ratings' | 'notes' | 'watchedDates'>,
): string {
  const watchedSet = new Set(state.watchedIds);
  const queueSet = new Set(state.queueIds);
  const favSet = new Set(state.favoriteIds);

  const sorted = [...mediaRows].sort((a, b) => a.chronological_order - b.chronological_order);
  const rows: WatchlistCsvRow[] = sorted.map((m) => ({
    id: m.id,
    title: m.title,
    watched: watchedSet.has(m.id) ? 'true' : 'false',
    watched_date: state.watchedDates[m.id] ?? '',
    queued: queueSet.has(m.id) ? 'true' : 'false',
    favorite: favSet.has(m.id) ? 'true' : 'false',
    rating: state.ratings[m.id] ? String(state.ratings[m.id]) : '',
    note: state.notes[m.id] ?? '',
  }));

  return Papa.unparse(rows, {
    columns: ['id', 'title', 'watched', 'watched_date', 'queued', 'favorite', 'rating', 'note'],
  });
}

/**
 * Parses an exported watchlist CSV back into validated state slices.
 * Safely ignores unknown IDs and preserves notes containing commas or newlines.
 */
export function importWatchlistFromCsv(
  csvText: string,
  validIds: Set<string>,
): Partial<PersistedSlice> {
  const cleaned = csvText.replace(/^\uFEFF/, '');
  const parsed = Papa.parse<Record<string, string>>(cleaned, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim().toLowerCase(),
  });

  const watchedIds: string[] = [];
  const queueIds: string[] = [];
  const favoriteIds: string[] = [];
  const ratings: Record<string, number> = {};
  const notes: Record<string, string> = {};
  const watchedDates: Record<string, string> = {};

  for (const row of parsed.data) {
    const id = (row.id ?? '').trim();
    if (!id || !validIds.has(id)) continue;

    if (String(row.watched ?? '').trim().toLowerCase() === 'true') {
      watchedIds.push(id);
    }
    const date = (row.watched_date ?? '').trim();
    if (date) watchedDates[id] = date;

    if (String(row.queued ?? '').trim().toLowerCase() === 'true') {
      queueIds.push(id);
    }
    if (String(row.favorite ?? '').trim().toLowerCase() === 'true') {
      favoriteIds.push(id);
    }
    const r = Number((row.rating ?? '').trim());
    if (Number.isFinite(r) && r >= 1 && r <= 5) {
      ratings[id] = r;
    }
    const note = (row.note ?? '').trim();
    if (note) notes[id] = note;
  }

  return {
    watchedIds,
    queueIds,
    favoriteIds,
    ratings,
    notes,
    watchedDates,
  };
}

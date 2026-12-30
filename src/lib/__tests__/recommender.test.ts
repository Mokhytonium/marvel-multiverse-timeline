import { describe, expect, it } from 'vitest';
import type { MediaRow, PrerequisiteRow } from '../../data/types';
import { computeRecommendations } from '../recommender';
import { exportWatchlistToCsv, importWatchlistFromCsv } from '../watchlistCsv';

function mkMedia(id: string, title: string, order: number, year: number, earth = 'earth-616'): MediaRow {
  return {
    id,
    chronological_order: order,
    title,
    type: 'movie',
    studio: 'marvel_studios',
    canon_status: 'mcu_canon',
    saga: 'multiverse',
    phase: '4',
    release_year: year,
    timeline_year_start: year,
    timeline_year_end: year,
    timeline_tag: String(year),
    date_certainty: 'official',
    primary_earth: earth,
    earths_visited: [],
    has_time_travel: false,
    has_multiverse_travel: false,
    travel_event_ids: [],
    post_credits_earth: '',
    poster_url: '',
    poster_source: '',
  };
}

function mkPrereq(id: string, deps: string[]): PrerequisiteRow {
  return {
    media_id: id,
    title: id,
    prereq_count: deps.length,
    direct_prereq_ids: deps,
    direct_prereq_titles: deps,
    reason: '',
  };
}

describe('hybrid recommender & watchlist CSV', () => {
  const rows = [
    mkMedia('mcu-003', 'Iron Man', 1, 2008),
    mkMedia('a', 'WandaVision', 2, 2021),
    mkMedia('b', 'Doctor Strange: MoM', 3, 2022),
    mkMedia('c', 'Avengers: Doomsday', 4, 2026),
  ];
  const byId = new Map(rows.map((r) => [r.id, r]));
  const prereqs = new Map<string, PrerequisiteRow>([
    ['mcu-003', mkPrereq('mcu-003', [])],
    ['a', mkPrereq('a', [])],
    ['b', mkPrereq('b', ['a'])],
    ['c', mkPrereq('c', ['b'])],
  ]);
  const chars = new Map<string, string[]>([
    ['mcu-003', ['Tony Stark']],
    ['a', ['Wanda Maximoff']],
    ['b', ['Wanda Maximoff', 'Doctor Strange']],
    ['c', ['Doctor Doom', 'Wanda Maximoff']],
  ]);

  it('returns curated starters on cold start', () => {
    const recs = computeRecommendations(rows, byId, prereqs, chars, {
      watchedIds: new Set(),
      queueIds: new Set(),
      favoriteIds: new Set(),
      ratings: {},
      watchedDates: {},
      orderMode: 'chronological',
    });
    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].media.id).toBe('mcu-003');
  });

  it('prioritizes prerequisites that unlock queued titles', () => {
    const recs = computeRecommendations(rows, byId, prereqs, chars, {
      watchedIds: new Set(['mcu-003', 'a']),
      queueIds: new Set(['c']),
      favoriteIds: new Set(['a']),
      ratings: { a: 5 },
      watchedDates: {},
      orderMode: 'chronological',
    });
    expect(recs[0].media.id).toBe('b');
    expect(recs[0].reason).toContain('Doomsday');
  });

  it('round-trips full watchlist CSV including commas in notes', () => {
    const csv = exportWatchlistToCsv(rows, {
      watchedIds: ['mcu-003', 'a'],
      queueIds: ['c'],
      favoriteIds: ['a'],
      ratings: { 'mcu-003': 5, a: 4 },
      notes: { a: 'Loved the finale, emotional!' },
      watchedDates: { 'mcu-003': '2026-12-01' },
    });
    const imported = importWatchlistFromCsv(csv, new Set(rows.map((r) => r.id)));
    expect(imported.watchedIds).toEqual(['mcu-003', 'a']);
    expect(imported.queueIds).toEqual(['c']);
    expect(imported.favoriteIds).toEqual(['a']);
    expect(imported.ratings).toEqual({ 'mcu-003': 5, a: 4 });
    expect(imported.notes?.a).toBe('Loved the finale, emotional!');
    expect(imported.watchedDates?.['mcu-003']).toBe('2026-12-01');
  });
});

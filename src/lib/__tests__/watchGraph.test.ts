import { describe, expect, it } from 'vitest';
import type { MediaRow, PrerequisiteRow } from '../../data/types';
import {
  buildWatchPlan,
  computeDagDepths,
  computeTransitiveReduction,
  getNextReadyTitles,
  getPrereqClosure,
  getRankTier,
  topologicalWatchOrder,
} from '../watchGraph';
import { catmullRomToBezierPath } from '../splines';

function mkMedia(id: string, order: number, releaseYear: number): MediaRow {
  return {
    id,
    chronological_order: order,
    title: id,
    type: 'movie',
    studio: 'marvel_studios',
    canon_status: 'mcu_canon',
    saga: 'infinity',
    phase: '1',
    release_year: releaseYear,
    timeline_year_start: releaseYear,
    timeline_year_end: releaseYear,
    timeline_tag: String(releaseYear),
    date_certainty: 'official',
    primary_earth: 'earth-616',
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
    reason: deps.length ? 'test' : '',
  };
}

const rows = [
  mkMedia('a', 1, 2008),
  mkMedia('b', 2, 2010),
  mkMedia('c', 3, 2012),
  mkMedia('d', 4, 2019),
];
const byId = new Map(rows.map((r) => [r.id, r]));
const prereqs = new Map<string, PrerequisiteRow>([
  ['a', mkPrereq('a', [])],
  ['b', mkPrereq('b', ['a'])],
  ['c', mkPrereq('c', ['b'])],
  ['d', mkPrereq('d', ['a', 'c'])], // 'a' is transitive via c -> b -> a
]);

describe('watchGraph DAG algorithms', () => {
  it('computes Reverse BFS prerequisite closure', () => {
    const closure = getPrereqClosure('d', prereqs);
    expect([...closure].sort()).toEqual(['a', 'b', 'c']);
  });

  it('produces valid Kahn topological watch order', () => {
    const order = topologicalWatchOrder(['d', 'c', 'a', 'b'], 'chronological', byId, prereqs);
    expect(order).toEqual(['a', 'b', 'c', 'd']);
  });

  it('subtracts already-watched titles in buildWatchPlan', () => {
    const plan = buildWatchPlan('d', new Set(['a', 'b']), 'chronological', byId, prereqs);
    expect(plan.allPrereqIds).toEqual(['a', 'b', 'c']);
    expect(plan.remainingIds).toEqual(['c']);
    expect(plan.watchedPrereqCount).toBe(2);
  });

  it('computes Next Ready Frontier (in-degree 0 unwatched)', () => {
    expect(getNextReadyTitles(new Set(), rows, prereqs).map((m) => m.id)).toEqual(['a']);
    expect(getNextReadyTitles(new Set(['a']), rows, prereqs).map((m) => m.id)).toEqual(['b']);
  });

  it('computes Critical Path DAG depths', () => {
    const depths = computeDagDepths(rows, prereqs);
    expect(depths.get('a')).toBe(0);
    expect(depths.get('b')).toBe(1);
    expect(depths.get('c')).toBe(2);
    expect(depths.get('d')).toBe(3);
  });

  it('identifies redundant edges via Transitive Reduction', () => {
    const tr = computeTransitiveReduction(prereqs);
    expect(tr.get('d')?.essential).toEqual(['c']);
    expect(tr.get('d')?.redundant).toEqual(['a']);
  });

  it('maps rank tiers accurately', () => {
    expect(getRankTier(0).id).toBe('variant');
    expect(getRankTier(40).id).toBe('avenger');
    expect(getRankTier(85).id).toBe('nexus_being');
    expect(getRankTier(100).id).toBe('god_of_stories');
  });

  it('generates smooth Catmull-Rom Bezier path strings', () => {
    const path = catmullRomToBezierPath([
      { x: 0, y: 10 },
      { x: 100, y: 40 },
      { x: 200, y: 10 },
    ]);
    expect(path.startsWith('M 0.0 10.0')).toBe(true);
    expect(path).toContain('C ');
  });
});

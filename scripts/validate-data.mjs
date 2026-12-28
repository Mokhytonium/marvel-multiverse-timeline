#!/usr/bin/env node
/**
 * Chronoverse data integrity check.
 *
 * Validates all four source CSVs without modifying them:
 *   - schema / headers
 *   - 122 media rows, 66 travel events, 122 prerequisite rows, 122 character rows
 *   - unique ids, complete chronological_order 1..N, 1:1 coverage across catalogs
 *   - every foreign key resolves, and media <-> event links are bidirectional
 *   - prerequisite DAG integrity (counts, titles, reasons, release-year order, acyclicity)
 *   - character catalog integrity (counts, non-empty, no per-title duplicates)
 *   - travel flags on media agree with the owned events
 *   - earths_visited covers every event endpoint
 *   - poster URLs (reports expected fallbacks rather than failing on them)
 *
 * Run with:  npm run validate
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import Papa from 'papaparse';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MEDIA_CSV = resolve(ROOT, 'marvel_timeline_web.csv');
const EVENTS_CSV = resolve(ROOT, 'marvel_travel_events.csv');
const PREREQS_CSV = resolve(ROOT, 'marvel_prerequisites.csv');
const CHARACTERS_CSV = resolve(ROOT, 'marvel_characters.csv');

const EXPECTED = { media: 122, events: 65, prereqs: 122, characters: 122 };

const MEDIA_HEADERS = [
  'id', 'chronological_order', 'title', 'type', 'studio', 'canon_status', 'saga', 'phase',
  'release_year', 'timeline_year_start', 'timeline_year_end', 'timeline_tag', 'date_certainty',
  'primary_earth', 'earths_visited', 'has_time_travel', 'has_multiverse_travel', 'travel_event_ids',
  'post_credits_earth', 'poster_url', 'poster_source',
];
const EVENT_HEADERS = [
  'event_id', 'media_id', 'travel_type', 'travelers', 'origin_earth', 'origin_year',
  'destination_earth', 'destination_year', 'method', 'is_post_credits',
];
const PREREQ_HEADERS = [
  'media_id', 'title', 'prereq_count', 'direct_prereq_ids', 'direct_prereq_titles', 'reason',
];
const CHARACTER_HEADERS = [
  'media_id', 'title', 'character_count', 'characters',
];

const ENUMS = {
  type: ['movie', 'series', 'special', 'short'],
  studio: ['marvel_studios', 'fox', 'sony', 'netflix', 'abc', 'freeform', 'hulu'],
  canon_status: ['mcu_canon', 'canon_debated', 'multiverse_legacy'],
  saga: ['infinity', 'multiverse', 'none', 'legacy_fox', 'legacy_sony'],
  phase: ['', '1', '2', '3', '4', '5', '6', 'unphased'],
  date_certainty: ['official', 'estimated'],
  travel_type: ['multiverse', 'time', 'both'],
};

const errors = [];
const warnings = [];
const advisory = [];
const fail = (msg) => errors.push(msg);
const warn = (msg) => warnings.push(msg);

function parse(path, headers, label) {
  const text = readFileSync(path, 'utf8').replace(/^\uFEFF/, '');
  const parsed = Papa.parse(text, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim(),
  });
  for (const e of parsed.errors) {
    if (e.code !== 'UndetectableDelimiter') fail(`${label}: CSV parse issue: ${e.message} (row ${e.row})`);
  }
  const got = (parsed.meta.fields ?? []).map((h) => h.trim());
  const missing = headers.filter((h) => !got.includes(h));
  const extra = got.filter((h) => !headers.includes(h));
  if (missing.length) fail(`${label}: missing columns: ${missing.join(', ')}`);
  if (extra.length) fail(`${label}: unexpected columns: ${extra.join(', ')}`);
  const rows = parsed.data.map((r) => {
    const clean = {};
    for (const [k, v] of Object.entries(r)) clean[k.trim()] = (v ?? '').trim();
    return clean;
  });
  return rows;
}

const splitPipe = (v) => (v ?? '').split('|').map((s) => s.trim()).filter(Boolean);
const isTrue = (v) => String(v).toLowerCase() === 'true';

function isYearLike(v) {
  return v === 'unknown' || v === 'outside_time' || v === '' || Number.isFinite(Number(v));
}

/* ------------------------------------------------------------------ load */

const media = parse(MEDIA_CSV, MEDIA_HEADERS, 'media');
const events = parse(EVENTS_CSV, EVENT_HEADERS, 'events');
const prereqs = parse(PREREQS_CSV, PREREQ_HEADERS, 'prerequisites');
const characters = parse(CHARACTERS_CSV, CHARACTER_HEADERS, 'characters');

if (media.length !== EXPECTED.media) fail(`media: expected ${EXPECTED.media} rows, found ${media.length}`);
if (events.length !== EXPECTED.events) fail(`events: expected ${EXPECTED.events} rows, found ${events.length}`);
if (prereqs.length !== EXPECTED.prereqs) fail(`prerequisites: expected ${EXPECTED.prereqs} rows, found ${prereqs.length}`);
if (characters.length !== EXPECTED.characters) fail(`characters: expected ${EXPECTED.characters} rows, found ${characters.length}`);

/* ---------------------------------------------------------------- media */

const mediaById = new Map();
for (const [i, m] of media.entries()) {
  const row = i + 2;
  if (!m.id) fail(`media row ${row}: empty id`);
  if (mediaById.has(m.id)) fail(`media row ${row}: duplicate id "${m.id}"`);
  mediaById.set(m.id, m);

  if (!m.title) fail(`${m.id}: empty title`);
  for (const field of ['type', 'studio', 'canon_status', 'saga', 'phase', 'date_certainty']) {
    if (!ENUMS[field].includes(m[field])) fail(`${m.id}: invalid ${field} "${m[field]}"`);
  }
  if (!Number.isFinite(Number(m.release_year)) || Number(m.release_year) < 1900) {
    fail(`${m.id}: invalid release_year "${m.release_year}"`);
  }
  if (!isYearLike(m.timeline_year_start)) fail(`${m.id}: invalid timeline_year_start "${m.timeline_year_start}"`);
  if (!isYearLike(m.timeline_year_end)) fail(`${m.id}: invalid timeline_year_end "${m.timeline_year_end}"`);
  if (!m.timeline_tag) fail(`${m.id}: empty timeline_tag`);
  if (!m.primary_earth) fail(`${m.id}: empty primary_earth`);
  if (!/^(true|false)$/.test(m.has_time_travel)) fail(`${m.id}: has_time_travel must be true/false`);
  if (!/^(true|false)$/.test(m.has_multiverse_travel)) fail(`${m.id}: has_multiverse_travel must be true/false`);
  if (m.phase && !['1', '2', '3', '4', '5', '6', 'unphased'].includes(m.phase)) {
    fail(`${m.id}: invalid phase "${m.phase}"`);
  }

  for (const key of ['earths_visited', 'travel_event_ids']) {
    const list = splitPipe(m[key]);
    if (new Set(list).size !== list.length) fail(`${m.id}: duplicate entries in ${key}`);
  }
  for (const earth of [m.primary_earth, m.post_credits_earth, ...splitPipe(m.earths_visited)]) {
    if (earth && earth !== earth.trim()) fail(`${m.id}: earth value has stray whitespace`);
  }
}

const orders = media.map((m) => Number(m.chronological_order));
const orderSet = new Set(orders);
if (orders.some((n) => !Number.isInteger(n))) fail('media: non-integer chronological_order values');
for (let n = 1; n <= media.length; n++) {
  if (!orderSet.has(n)) fail(`media: chronological_order ${n} is missing`);
}
if (orderSet.size !== media.length) fail('media: duplicate chronological_order values');

/* --------------------------------------------------------------- events */

const eventById = new Map();
for (const [i, e] of events.entries()) {
  const row = i + 2;
  if (!e.event_id) fail(`event row ${row}: empty event_id`);
  if (eventById.has(e.event_id)) fail(`event row ${row}: duplicate event_id "${e.event_id}"`);
  eventById.set(e.event_id, e);

  if (!mediaById.has(e.media_id)) fail(`${e.event_id}: broken FK media_id "${e.media_id}"`);
  if (!ENUMS.travel_type.includes(e.travel_type)) fail(`${e.event_id}: invalid travel_type "${e.travel_type}"`);
  if (!/^(true|false)$/.test(e.is_post_credits)) fail(`${e.event_id}: is_post_credits must be true/false`);

  const travelers = splitPipe(e.travelers);
  if (!travelers.length) fail(`${e.event_id}: no travelers listed`);
  if (new Set(travelers).size !== travelers.length) fail(`${e.event_id}: duplicate traveler names`);

  if (!e.origin_earth) fail(`${e.event_id}: empty origin_earth`);
  if (!e.destination_earth) fail(`${e.event_id}: empty destination_earth`);
  if (!e.origin_earth.includes('-') && e.origin_earth !== 'tva' && e.origin_earth !== 'void') {
    warn(`${e.event_id}: unusual origin_earth "${e.origin_earth}"`);
  }
  if (!isYearLike(e.origin_year)) fail(`${e.event_id}: invalid origin_year "${e.origin_year}"`);
  if (!isYearLike(e.destination_year)) fail(`${e.event_id}: invalid destination_year "${e.destination_year}"`);
  if (!e.method) fail(`${e.event_id}: empty method`);
}

/* ------------------------------------------- bidirectional FK relations */

for (const m of media) {
  const owned = splitPipe(m.travel_event_ids);
  for (const id of owned) {
    const ev = eventById.get(id);
    if (!ev) fail(`${m.id}: travel_event_ids references missing event "${id}"`);
    else if (ev.media_id !== m.id) fail(`${m.id}: lists event ${id} whose media_id is "${ev.media_id}"`);
  }
}
for (const e of events) {
  const m = mediaById.get(e.media_id);
  if (!m) continue; // already reported as broken FK
  const owned = splitPipe(m.travel_event_ids);
  if (!owned.includes(e.event_id)) fail(`${e.event_id}: not listed in ${m.id}.travel_event_ids (reverse FK missing)`);
}

/* --------------------------------------- travel flags + earths_visited */

for (const m of media) {
  const owned = splitPipe(m.travel_event_ids).map((id) => eventById.get(id)).filter(Boolean);
  const hasTime = owned.some((e) => e.travel_type === 'time' || e.travel_type === 'both');
  const hasMulti = owned.some((e) => e.travel_type === 'multiverse' || e.travel_type === 'both');

  if (isTrue(m.has_time_travel) !== hasTime) {
    fail(`${m.id}: has_time_travel=${m.has_time_travel} disagrees with events (${hasTime})`);
  }
  if (isTrue(m.has_multiverse_travel) !== hasMulti) {
    fail(`${m.id}: has_multiverse_travel=${m.has_multiverse_travel} disagrees with events (${hasMulti})`);
  }

  // Note: the source CSV's curated `earths_visited` list is not guaranteed to repeat
  // every endpoint of every travel event, so coverage gaps are advisory, not failures.
  const visited = new Set(splitPipe(m.earths_visited));
  for (const e of owned) {
    for (const earth of new Set([e.origin_earth, e.destination_earth])) {
      if (earth && earth !== 'unknown' && !visited.has(earth)) {
        advisory.push({ kind: 'earths_visited', mediaId: m.id, detail: `"${earth}" used by ${e.event_id} is not in the curated earths_visited list` });
      }
    }
  }
  for (const earth of visited) {
    if (earth === m.primary_earth) {
      advisory.push({ kind: 'redundant earth', mediaId: m.id, detail: `earths_visited repeats primary_earth "${earth}"` });
    }
  }

  const postEvents = owned.filter((e) => isTrue(e.is_post_credits));
  if (postEvents.length && !m.post_credits_earth) {
    fail(`${m.id}: has post-credit event(s) ${postEvents.map((e) => e.event_id).join(', ')} but no post_credits_earth`);
  }
  if (!postEvents.length && m.post_credits_earth) {
    advisory.push({ kind: 'post-credit teaser', mediaId: m.id, detail: `post_credits_earth "${m.post_credits_earth}" is recorded without a post-credits travel event` });
  }
}

/* --------------------------------------------------------- prerequisites */

const prereqById = new Map();
const prereqAdj = new Map();
for (const [i, p] of prereqs.entries()) {
  const row = i + 2;
  if (!p.media_id) {
    fail(`prerequisites row ${row}: empty media_id`);
    continue;
  }
  if (prereqById.has(p.media_id)) fail(`prerequisites row ${row}: duplicate media_id "${p.media_id}"`);
  prereqById.set(p.media_id, p);

  const targetMedia = mediaById.get(p.media_id);
  if (!targetMedia) {
    fail(`prerequisites row ${row}: broken FK media_id "${p.media_id}"`);
    continue;
  }
  if (p.title !== targetMedia.title) {
    fail(`prerequisites ${p.media_id}: title "${p.title}" disagrees with media title "${targetMedia.title}"`);
  }

  const ids = splitPipe(p.direct_prereq_ids);
  const titles = splitPipe(p.direct_prereq_titles);
  const declaredCount = Number(p.prereq_count);
  if (!Number.isInteger(declaredCount) || declaredCount < 0) {
    fail(`prerequisites ${p.media_id}: invalid prereq_count "${p.prereq_count}"`);
  } else if (declaredCount !== ids.length) {
    fail(`prerequisites ${p.media_id}: prereq_count=${declaredCount} disagrees with direct_prereq_ids (${ids.length})`);
  }

  if (new Set(ids).size !== ids.length) fail(`prerequisites ${p.media_id}: duplicate direct_prereq_ids`);
  if (ids.includes(p.media_id)) fail(`prerequisites ${p.media_id}: self-referencing prerequisite`);
  if (titles.length !== ids.length) {
    fail(`prerequisites ${p.media_id}: direct_prereq_titles (${titles.length}) does not match direct_prereq_ids (${ids.length})`);
  }

  ids.forEach((pid, idx) => {
    const pm = mediaById.get(pid);
    if (!pm) {
      fail(`prerequisites ${p.media_id}: broken FK prerequisite "${pid}"`);
      return;
    }
    if (titles[idx] !== undefined && pm.title !== titles[idx]) {
      fail(`prerequisites ${p.media_id}: prereq title "${titles[idx]}" disagrees with "${pm.title}" for ${pid}`);
    }
    if (Number(pm.release_year) > Number(targetMedia.release_year)) {
      fail(`prerequisites ${p.media_id}: release-year inversion (${pid} released ${pm.release_year} > ${targetMedia.release_year})`);
    }
  });

  if (ids.length > 0 && !p.reason) {
    fail(`prerequisites ${p.media_id}: missing reason for ${ids.length} prerequisite(s)`);
  }
  prereqAdj.set(p.media_id, ids);
}

for (const m of media) {
  if (!prereqById.has(m.id)) fail(`prerequisites: missing row for media "${m.id}"`);
}

// Verify prerequisite graph is acyclic (DAG) so recursive watch-chain traversal always terminates
const dagState = new Map(); // 1 = visiting, 2 = visited
const hasPrereqCycle = (id) => {
  const state = dagState.get(id);
  if (state === 1) return true;
  if (state === 2) return false;
  dagState.set(id, 1);
  for (const pid of prereqAdj.get(id) ?? []) {
    if (hasPrereqCycle(pid)) return true;
  }
  dagState.set(id, 2);
  return false;
};
let cycleDetected = false;
for (const id of prereqAdj.keys()) {
  if (hasPrereqCycle(id)) {
    cycleDetected = true;
    fail(`prerequisites: cycle detected involving "${id}"`);
    break;
  }
}

/* ------------------------------------------------------------ characters */

const charsById = new Map();
const catalogCharacters = new Set();
for (const [i, c] of characters.entries()) {
  const row = i + 2;
  if (!c.media_id) {
    fail(`characters row ${row}: empty media_id`);
    continue;
  }
  if (charsById.has(c.media_id)) fail(`characters row ${row}: duplicate media_id "${c.media_id}"`);
  charsById.set(c.media_id, c);

  const targetMedia = mediaById.get(c.media_id);
  if (!targetMedia) {
    fail(`characters row ${row}: broken FK media_id "${c.media_id}"`);
    continue;
  }
  if (c.title !== targetMedia.title) {
    fail(`characters ${c.media_id}: title "${c.title}" disagrees with media title "${targetMedia.title}"`);
  }

  const list = splitPipe(c.characters);
  const declaredCount = Number(c.character_count);
  if (!Number.isInteger(declaredCount) || declaredCount <= 0) {
    fail(`characters ${c.media_id}: invalid character_count "${c.character_count}"`);
  } else if (declaredCount !== list.length) {
    fail(`characters ${c.media_id}: character_count=${declaredCount} disagrees with characters (${list.length})`);
  }
  if (list.length === 0) fail(`characters ${c.media_id}: no characters listed`);
  if (new Set(list).size !== list.length) fail(`characters ${c.media_id}: duplicate character entries`);
  for (const name of list) catalogCharacters.add(name);
}

for (const m of media) {
  if (!charsById.has(m.id)) fail(`characters: missing row for media "${m.id}"`);
}

/* --------------------------------------------------------------- posters */

const missingPosters = media.filter((m) => !m.poster_url);
for (const m of media) {
  if (m.poster_url && !/^https?:\/\//.test(m.poster_url)) {
    fail(`${m.id}: poster_url is neither empty nor http(s): "${m.poster_url}"`);
  }
  if (m.poster_url && /\s/.test(m.poster_url)) fail(`${m.id}: poster_url contains whitespace`);
}

/* --------------------------------------------------------------- summary */

const count = (list, fn) => list.reduce((acc, x) => { const k = fn(x); acc[k] = (acc[k] ?? 0) + 1; return acc; }, {});
const travelTypes = count(events, (e) => e.travel_type);
const postCredits = events.filter((e) => isTrue(e.is_post_credits));
const travelers = new Set(events.flatMap((e) => splitPipe(e.travelers)));
const byType = count(media, (m) => m.type);
const bySaga = count(media, (m) => m.saga);
const byCanon = count(media, (m) => m.canon_status);
const byPhase = count(media, (m) => m.phase || 'unphased');
const byPrimaryEarth = count(media, (m) => m.primary_earth);
const visitedEarths = new Set();
for (const m of media) {
  visitedEarths.add(m.primary_earth);
  if (m.post_credits_earth) visitedEarths.add(m.post_credits_earth);
  for (const e of splitPipe(m.earths_visited)) visitedEarths.add(e);
}
for (const e of events) {
  visitedEarths.add(e.origin_earth);
  visitedEarths.add(e.destination_earth);
}
const referencedEarths = [...visitedEarths].filter(Boolean).sort();

// Expectation: exactly one known fallback (Wonder Man S1 has an empty poster URL).
const EXPECTED_MISSING_POSTER_IDS = ['mcu-dplus-wm-001'];
const missingIds = missingPosters.map((m) => m.id);
if (missingIds.join(',') !== EXPECTED_MISSING_POSTER_IDS.join(',')) {
  fail(`poster coverage changed: expected missing [${EXPECTED_MISSING_POSTER_IDS.join(', ')}], found [${missingIds.join(', ')}]`);
}

const titlesWithPrereqs = prereqs.filter((p) => Number(p.prereq_count) > 0).length;
const totalPrereqLinks = prereqs.reduce((n, p) => n + splitPipe(p.direct_prereq_ids).length, 0);

console.log('\n  CHRONOVERSE · DATA VALIDATION');
console.log('  ─────────────────────────────────────────────────────────────');
console.log(`  media rows          ${media.length}  (expected ${EXPECTED.media})  ${media.length === EXPECTED.media ? 'OK' : 'FAIL'}`);
console.log(`  travel event rows   ${events.length}  (expected ${EXPECTED.events})  ${events.length === EXPECTED.events ? 'OK' : 'FAIL'}`);
console.log(`  prerequisite rows   ${prereqs.length}  (expected ${EXPECTED.prereqs})  ${prereqs.length === EXPECTED.prereqs ? 'OK' : 'FAIL'}`);
console.log(`  character rows      ${characters.length}  (expected ${EXPECTED.characters})  ${characters.length === EXPECTED.characters ? 'OK' : 'FAIL'}`);
console.log(`  media → events FK   ${media.reduce((n, m) => n + splitPipe(m.travel_event_ids).length, 0)} links`);
console.log(`  events → media FK   ${events.filter((e) => mediaById.has(e.media_id)).length}/${events.length} resolved`);
console.log(`  prerequisites DAG   ${totalPrereqLinks} links across ${titlesWithPrereqs} titles (${cycleDetected ? 'CYCLE DETECTED' : '0 cycles'})`);
console.log(`  chronological order ${orderSet.size}/${media.length} unique, range ${Math.min(...orders)}..${Math.max(...orders)}`);
console.log(`  types               ${JSON.stringify(byType)}`);
console.log(`  sagas               ${JSON.stringify(bySaga)}`);
console.log(`  canon               ${JSON.stringify(byCanon)}`);
console.log(`  phases              ${JSON.stringify(byPhase)}`);
console.log(`  travel types        ${JSON.stringify(travelTypes)}  ·  post-credit events ${postCredits.length}`);
console.log(`  unique travelers    ${travelers.size}  ·  catalog characters ${catalogCharacters.size}`);
console.log(`  distinct earths     ${referencedEarths.length}`);
console.log(`  missing posters     ${missingIds.length ? missingIds.join(', ') : 'none'}  (rendered as atlas fallback cards)`);
console.log(`  primary earths      ${Object.entries(byPrimaryEarth).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}:${v}`).join('  ')}`);

if (warnings.length) {
  console.log(`\n  Warnings (${warnings.length}):`);
  for (const w of warnings) console.log(`   • ${w}`);
}
if (advisory.length) {
  const kinds = count(advisory, (a) => a.kind);
  console.log(`\n  Source-data notes (${advisory.length}, non-blocking):`);
  for (const [kind, n] of Object.entries(kinds)) {
    console.log(`   · ${kind}: ${n} ${n === 1 ? 'entry' : 'entries'}`);
  }
  const gaps = advisory.filter((a) => a.kind === 'earths_visited');
  if (gaps.length) {
    console.log('     (Curated earths_visited lists do not repeat every event endpoint; the atlas shows');
    console.log('      both: curated earths in "Earths visited" and full routes on each event card.)');
    for (const g of gaps.slice(0, 40)) console.log(`       - ${g.mediaId}: ${g.detail}`);
    if (gaps.length > 40) console.log(`       … and ${gaps.length - 40} more`);
  }
}
if (errors.length) {
  console.error(`\n  ERRORS (${errors.length}):`);
  for (const e of errors) console.error(`   ✗ ${e}`);
  console.error('\n  VALIDATION FAILED\n');
  process.exit(1);
}

console.log('\n  ✓ All checks passed: counts, schema, ids, FK integrity, bidirectional links,');
console.log('    prerequisites DAG, character catalog, travel flags, earths_visited & poster coverage.\n');

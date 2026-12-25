import Papa from 'papaparse';
import mediaCsv from '../../marvel_timeline_web.csv?raw';
import eventsCsv from '../../marvel_travel_events.csv?raw';
import prereqsCsv from '../../marvel_prerequisites.csv?raw';
import charactersCsv from '../../marvel_characters.csv?raw';
import type {
  CanonKey,
  DateCertainty,
  MediaRow,
  MediaType,
  PrerequisiteRow,
  SagaKey,
  TravelEventRow,
  TravelType,
  ValidationReport,
} from './types';

const splitPipe = (value: string | undefined): string[] =>
  (value ?? '')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

const parseBool = (value: string | undefined) => String(value).trim().toLowerCase() === 'true';

function parseChronologyYear(raw: string): number | 'unknown' | 'outside_time' {
  const value = (raw ?? '').trim();
  if (value === 'outside_time') return 'outside_time';
  if (value === 'unknown' || value === '') return 'unknown';
  const n = Number(value);
  return Number.isFinite(n) ? n : 'unknown';
}

function parseCsv<T>(csv: string): T[] {
  const result = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim(),
  });
  if (result.errors.length) {
    console.warn('[chronoverse] CSV parse warnings', result.errors.slice(0, 5));
  }
  return result.data.map((row) => {
    const clean: Record<string, string> = {};
    for (const [key, value] of Object.entries(row)) clean[key] = (value ?? '').trim();
    return clean as unknown as T;
  });
}

function normalizeMedia(raw: Record<string, string>): MediaRow {
  const start = parseChronologyYear(raw.timeline_year_start);
  const end = parseChronologyYear(raw.timeline_year_end);
  return {
    id: raw.id,
    chronological_order: Number(raw.chronological_order),
    title: raw.title,
    type: raw.type as MediaType,
    studio: raw.studio,
    canon_status: raw.canon_status as CanonKey,
    saga: raw.saga as SagaKey,
    phase: raw.phase ? raw.phase : null,
    release_year: Number(raw.release_year),
    timeline_year_start: typeof start === 'number' ? start : null,
    timeline_year_end: typeof end === 'number' ? end : null,
    timeline_tag: raw.timeline_tag,
    date_certainty: raw.date_certainty as DateCertainty,
    primary_earth: raw.primary_earth,
    earths_visited: splitPipe(raw.earths_visited),
    has_time_travel: parseBool(raw.has_time_travel),
    has_multiverse_travel: parseBool(raw.has_multiverse_travel),
    travel_event_ids: splitPipe(raw.travel_event_ids),
    post_credits_earth: raw.post_credits_earth ?? '',
    poster_url: raw.poster_url ?? '',
    poster_source: raw.poster_source ?? '',
  };
}

function normalizeEvent(raw: Record<string, string>): TravelEventRow {
  return {
    event_id: raw.event_id,
    media_id: raw.media_id,
    travel_type: raw.travel_type as TravelType,
    travelers: splitPipe(raw.travelers),
    origin_earth: raw.origin_earth,
    origin_year: parseChronologyYear(raw.origin_year),
    origin_year_raw: raw.origin_year,
    destination_earth: raw.destination_earth,
    destination_year: parseChronologyYear(raw.destination_year),
    destination_year_raw: raw.destination_year,
    method: raw.method,
    is_post_credits: parseBool(raw.is_post_credits),
  };
}

function validate(media: MediaRow[], events: TravelEventRow[]): ValidationReport {
  const errors: string[] = [];
  const mediaIds = new Map<string, MediaRow>();
  const duplicateIds: string[] = [];
  for (const m of media) {
    if (mediaIds.has(m.id)) duplicateIds.push(m.id);
    mediaIds.set(m.id, m);
  }
  const eventIds = new Map<string, TravelEventRow>();
  for (const e of events) {
    if (eventIds.has(e.event_id)) errors.push(`Duplicate event_id: ${e.event_id}`);
    eventIds.set(e.event_id, e);
  }
  for (const e of events) {
    if (!mediaIds.has(e.media_id)) errors.push(`${e.event_id} references unknown media_id ${e.media_id}`);
  }
  for (const m of media) {
    for (const eventId of m.travel_event_ids) {
      const ev = eventIds.get(eventId);
      if (!ev) errors.push(`${m.id} references unknown travel event ${eventId}`);
      else if (ev.media_id !== m.id) errors.push(`${m.id} lists ${eventId}, owned by ${ev.media_id}`);
    }
  }
  for (const e of events) {
    if (!mediaIds.get(e.media_id)?.travel_event_ids.includes(e.event_id)) {
      errors.push(`${e.event_id} (${e.media_id}) is not listed in travel_event_ids`);
    }
  }
  const missingPosterIds = media.filter((m) => !m.poster_url).map((m) => m.id);
  return {
    mediaCount: media.length,
    eventCount: events.length,
    errors,
    missingPosterIds,
    duplicateIds,
  };
}

export const mediaRows: MediaRow[] = parseCsv<Record<string, string>>(mediaCsv).map(normalizeMedia);
export const travelEventRows: TravelEventRow[] = parseCsv<Record<string, string>>(eventsCsv).map(
  normalizeEvent,
);

export const validationReport: ValidationReport = validate(mediaRows, travelEventRows);

export const mediaById: Map<string, MediaRow> = new Map(mediaRows.map((m) => [m.id, m]));
export const eventById: Map<string, TravelEventRow> = new Map(
  travelEventRows.map((e) => [e.event_id, e]),
);

export const eventsByMedia: Map<string, TravelEventRow[]> = (() => {
  const map = new Map<string, TravelEventRow[]>();
  for (const e of travelEventRows) {
    const list = map.get(e.media_id) ?? [];
    list.push(e);
    map.set(e.media_id, list);
  }
  return map;
})();

export const eventsByCharacter: Map<string, TravelEventRow[]> = (() => {
  const map = new Map<string, TravelEventRow[]>();
  for (const e of travelEventRows) {
    for (const name of e.travelers) {
      const list = map.get(name) ?? [];
      list.push(e);
      map.set(name, list);
    }
  }
  return map;
})();

export const allCharacters: string[] = [...eventsByCharacter.keys()].sort(
  (a, b) => (eventsByCharacter.get(b)?.length ?? 0) - (eventsByCharacter.get(a)?.length ?? 0) || a.localeCompare(b),
);

export const prereqsByMedia: Map<string, PrerequisiteRow> = (() => {
  const rows = parseCsv<Record<string, string>>(prereqsCsv);
  const map = new Map<string, PrerequisiteRow>();
  for (const r of rows) {
    if (!r.media_id) continue;
    map.set(r.media_id, {
      media_id: r.media_id,
      title: r.title,
      prereq_count: Number(r.prereq_count || 0),
      direct_prereq_ids: splitPipe(r.direct_prereq_ids),
      direct_prereq_titles: splitPipe(r.direct_prereq_titles),
      reason: r.reason ?? '',
    });
  }
  return map;
})();

export const charactersByMedia: Map<string, string[]> = (() => {
  const rows = parseCsv<Record<string, string>>(charactersCsv);
  const map = new Map<string, string[]>();
  for (const r of rows) {
    if (!r.media_id) continue;
    map.set(r.media_id, splitPipe(r.characters));
  }
  return map;
})();

export const mediaByCharacter: Map<string, string[]> = (() => {
  const map = new Map<string, string[]>();
  const sorted = [...mediaRows].sort((a, b) => a.chronological_order - b.chronological_order);
  for (const m of sorted) {
    const chars = charactersByMedia.get(m.id) ?? [];
    for (const c of chars) {
      const list = map.get(c) ?? [];
      list.push(m.id);
      map.set(c, list);
    }
  }
  return map;
})();

export const allCatalogCharacters: string[] = [...mediaByCharacter.keys()].sort(
  (a, b) =>
    (mediaByCharacter.get(b)?.length ?? 0) - (mediaByCharacter.get(a)?.length ?? 0) ||
    a.localeCompare(b),
);

if (import.meta.env.DEV && validationReport.errors.length) {
  console.error('[chronoverse] Data integrity errors', validationReport.errors);
}

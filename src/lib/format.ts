import type { CanonKey, MediaRow, MediaType, SagaKey, TravelEventRow, TravelType } from '../data/types';

export const CORE_EARTH_RAILS = [
  'earth-616',
  'earth-10005',
  'earth-96283',
  'earth-120703',
  'earth-688',
] as const;

export const MINOR_EARTH_ORDER = [
  'earth-10005-revised',
  'earth-92131',
  'earth-828',
  'earth-86445',
  'earth-19859',
  'earth-multiverse',
  'earth-89521',
] as const;

export const EARTH_LABELS: Record<string, string> = {
  'earth-616': 'Earth-616',
  'earth-10005': 'Earth-10005',
  'earth-10005-revised': 'Earth-10005 (Rev.)',
  'earth-96283': 'Earth-96283',
  'earth-120703': 'Earth-120703',
  'earth-688': 'Earth-688',
  'earth-92131': 'Earth-92131',
  'earth-828': 'Earth-828',
  'earth-838': 'Earth-838',
  'earth-86445': 'Earth-86445',
  'earth-19859': 'Earth-19859',
  'earth-89521': 'Earth-89521',
  'earth-multiverse': 'Multiverse',
  'earth-1127': 'Earth-1127',
  'earth-1438': 'Earth-1438',
  'earth-1602': 'Earth-1602',
  'earth-29929': 'Earth-29929',
  'earth-82111': 'Earth-82111',
  'earth-sinister-strange': 'Sinister Strange Earth',
  'earth-616-alt-1893': '616 Branch (1893)',
  'earth-616-alt-1940s': '616 Branch (1940s)',
  'earth-616-alt-1970': '616 Branch (1970)',
  'earth-616-alt-2012': '616 Branch (2012)',
  'earth-616-alt-2013': '616 Branch (2013)',
  'earth-616-alt-2014': '616 Branch (2014)',
  'earth-616-alt-2028': '616 Branch (2028)',
  'earth-616-alt-2091': '616 Branch (2091)',
  tva: 'TVA',
  void: 'The Void',
  'citadel-end-of-time': 'Citadel at End of Time',
  'dark-dimension': 'Dark Dimension',
  'quantum-realm': 'Quantum Realm',
  'gap-junction': 'Gap Junction',
  'nexus-of-realities': 'Nexus of Realities',
  'observation-plane': 'Observation Plane',
  'sanctum-infinitum': 'Sanctum Infinitum',
  'ta-lo': 'Ta Lo',
  battleworld: 'Battleworld',
  yggdrasil: 'Yggdrasil',
};

export const EARTH_SUBTITLES: Record<string, string> = {
  'earth-616': 'Sacred Timeline',
  'earth-10005': 'Fox X-Men',
  'earth-10005-revised': 'Fox Revised',
  'earth-96283': 'Raimi Spider-Man',
  'earth-120703': 'Webb Spider-Man',
  'earth-688': 'Sony SSU',
  'earth-92131': "X-Men '97",
  'earth-828': 'Fantastic Four',
  'earth-86445': 'YFN Spider-Man',
  'earth-19859': 'AoS Branch',
  'earth-multiverse': 'What If...?',
  'earth-89521': 'Marvel Zombies',
  tva: 'Time Variance Authority',
  void: 'Pruned Reality Waste',
};

export const SAGA_LABELS: Record<SagaKey, string> = {
  infinity: 'Infinity Saga',
  multiverse: 'Multiverse Saga',
  legacy_fox: 'Fox X-Men',
  legacy_sony: 'Sony Legacy',
  none: 'Standalone / TV',
};

export const TYPE_LABELS: Record<MediaType, string> = {
  movie: 'Movie',
  series: 'Series',
  special: 'Special',
  short: 'One-Shot / Short',
};

export const STUDIO_LABELS: Record<string, string> = {
  marvel_studios: 'Marvel Studios',
  fox: '20th Century Fox',
  sony: 'Sony Pictures',
  netflix: 'Netflix',
  abc: 'ABC',
  freeform: 'Freeform',
  hulu: 'Hulu',
};

export const CANON_LABELS: Record<CanonKey, string> = {
  mcu_canon: 'MCU Canon',
  canon_debated: 'Canon Debated',
  multiverse_legacy: 'Multiverse Legacy',
};

export const TRAVEL_TYPE_LABELS: Record<TravelType, string> = {
  multiverse: 'Multiverse',
  time: 'Time Travel',
  both: 'Time + Multiverse',
};

export function formatEarth(id: string): string {
  if (!id) return '—';
  if (EARTH_LABELS[id]) return EARTH_LABELS[id];
  return id
    .split('-')
    .map((p) => (p.length <= 3 ? p.toUpperCase() : p[0].toUpperCase() + p.slice(1)))
    .join(' ');
}

export function formatMethod(method: string): string {
  if (!method || method === 'unknown') return 'Unknown method';
  return method
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatYear(year: number | 'unknown' | 'outside_time' | string | null): string {
  if (year === null || year === undefined || year === '') return '—';
  if (year === 'outside_time') return 'Outside Time';
  if (year === 'unknown') return 'Unknown';
  const n = Number(year);
  if (!Number.isFinite(n)) return String(year);
  if (n < 0) return `${Math.abs(n)} BCE`;
  return String(n);
}

export function formatTimelineTag(tag: string, releaseYear: number): string {
  if (!tag) return String(releaseYear);
  if (tag === 'outside_time') return 'Outside Time';
  if (tag === 'unknown') return String(releaseYear);
  if (tag.startsWith('-')) {
    return tag.replace(/^-(\d+)-(\d+)$/, '$1 BCE–$2');
  }
  return tag.replace(/-/g, '–');
}

export function formatShortCardYear(row: MediaRow): string {
  if (row.timeline_tag === 'outside_time') return `${row.release_year} · OT`;
  if (row.timeline_year_start !== null && row.timeline_year_start < 0) {
    return `${row.release_year}`;
  }
  if (row.timeline_year_start !== null && row.timeline_year_end !== null && row.timeline_year_start !== row.timeline_year_end) {
    return `${row.timeline_year_start}–${String(row.timeline_year_end).slice(-2)}`;
  }
  if (row.timeline_year_start !== null) return String(row.timeline_year_start);
  return String(row.release_year);
}

export function formatShortTitle(title: string): string {
  return title
    .replace(/^Marvel One-Shot:\s*/i, '')
    .replace(/\s*\(Season\s+(\d+)\)/i, ' S$1')
    .replace(/^Spider-Man:\s*/i, 'SM: ')
    .replace(/^Guardians of the Galaxy\s*/i, 'GotG ')
    .replace(/^Captain America:\s*/i, 'Capt. America: ')
    .replace(/^Doctor Strange in the /i, 'Dr. Strange: ')
    .replace(/^Shang-Chi and the Legend of the Ten Rings$/i, 'Shang-Chi')
    .replace(/^Your Friendly Neighborhood Spider-Man/i, 'YFN Spider-Man')
    .replace(/^The Falcon and the Winter Soldier/i, 'Falcon & Winter Soldier')
    .replace(/^Ant-Man and the Wasp:\s*/i, 'Ant-Man: ')
    .replace(/^The Fantastic Four:\s*/i, 'Fantastic Four: ');
}

export function getTravelVisualKind(ev: TravelEventRow): 'post_credits' | 'both' | 'time' | 'multiverse' {
  if (ev.is_post_credits) return 'post_credits';
  return ev.travel_type;
}

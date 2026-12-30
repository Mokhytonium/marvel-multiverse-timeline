import type { MediaRow } from './types';

/**
 * Curated runtime (minutes) per title.
 * - Movies/specials/shorts: theatrical / streaming runtime.
 * - Series: total season runtime estimate (~episodes × avg episode length).
 */
export const RUNTIME_MINUTES: Record<string, number> = {
  // 1940s–1990s
  'mcu-001': 124,
  'mcu-short-001': 15,
  'abc-carter-001': 336,
  'abc-carter-002': 420,
  'fox-xmen-001': 131,
  'mcu-037': 130,
  'fox-xmen-002': 132,
  'fox-xmen-003': 107,
  'fox-xmen-004': 144,
  'fox-xmen-005': 114,
  'mcu-002': 123,
  'mcu-xmen97-001': 320,
  'mcu-xmen97-002': 320,

  // 2000s
  'fox-xmen-006': 104,
  'sony-tobey-001': 121,
  'fox-xmen-007': 133,
  'sony-tobey-002': 127,
  'fox-xmen-008': 104,
  'sony-tobey-003': 139,
  'mcu-003': 126,
  'mcu-004': 124,
  'mcu-005': 112,
  'mcu-short-002': 4,
  'mcu-006': 115,
  'mcu-short-003': 4,
  'mcu-007': 143,
  'mcu-short-004': 11,
  'sony-andrew-001': 136,
  'fox-xmen-009': 126,
  'mcu-008': 112,

  // 2013–2017
  'abc-aos-001': 946,
  'mcu-009': 130,
  'mcu-short-005': 14,
  'sony-andrew-002': 142,
  'mcu-010': 136,
  'mcu-011': 121,
  'mcu-groot-001': 5,
  'mcu-012': 136,
  'mcu-groot-002': 16,
  'mcu-groot-003': 20,
  'netflix-dd-001': 702,
  'abc-aos-002': 946,
  'netflix-jj-001': 676,
  'mcu-013': 141,
  'mcu-014': 117,
  'netflix-dd-002': 702,
  'netflix-lc-001': 702,
  'abc-aos-003': 946,
  'netflix-if-001': 702,
  'netflix-def-001': 400,
  'fox-xmen-010': 108,
  'mcu-015': 147,
  'mcu-dplus-yfnsm-001': 300,
  'mcu-024': 134,
  'mcu-016': 134,
  'mcu-017': 133,
  'netflix-pun-001': 689,
  'mcu-018': 115,
  'freeform-cd-001': 420,
  'abc-aos-004': 946,
  'abc-inhumans-001': 336,
  'netflix-jj-002': 676,
  'netflix-lc-002': 715,
  'netflix-if-002': 520,
  'netflix-dd-003': 650,
  'freeform-cd-002': 420,
  'hulu-run-001': 470,
  'hulu-run-002': 611,
  'hulu-run-003': 470,
  'mcu-019': 130,

  // 2018–2023
  'netflix-pun-002': 689,
  'netflix-jj-003': 676,
  'abc-aos-005': 946,
  'mcu-020': 118,
  'mcu-021': 149,
  'fox-xmen-011': 94,
  'fox-xmen-012': 119,
  'sony-venom-001': 112,
  'abc-aos-006': 559,
  'abc-aos-007': 559,
  'sony-venom-002': 97,
  'mcu-022': 181,
  'mcu-dplus-loki-001': 300,
  'mcu-dplus-loki-002': 305,
  'mcu-dplus-whatif-001': 295,
  'mcu-dplus-whatif-002': 288,
  'mcu-dplus-whatif-003': 260,
  'mcu-dplus-wv-001': 350,
  'mcu-dplus-zombies-001': 160,
  'mcu-025': 132,
  'mcu-dplus-fatws-001': 312,
  'mcu-023': 129,
  'mcu-026': 156,
  'mcu-027': 148,
  'sony-venom-003': 109,
  'mcu-028': 126,
  'mcu-034': 128,
  'mcu-dplus-hawk-001': 292,

  // 2025–2029
  'mcu-dplus-mk-001': 292,
  'mcu-030': 161,
  'mcu-dplus-echo-001': 210,
  'mcu-dplus-shehulk-001': 270,
  'mcu-dplus-ironheart-001': 270,
  'mcu-dplus-msmarvel-001': 272,
  'mcu-029': 118,
  'mcu-sp-001': 53,
  'mcu-sp-002': 42,
  'mcu-031': 124,
  'mcu-032': 150,
  'mcu-dplus-si-001': 270,
  'mcu-033': 105,
  'mcu-dplus-agatha-001': 360,
  'mcu-dplus-vq-001': 360,
  'mcu-dplus-ddba-001': 420,
  'mcu-dplus-wm-001': 280,
  'mcu-dplus-ddba-002': 380,
  'mcu-sp-003': 55,
  'mcu-035': 118,
  'mcu-036': 127,
  'mcu-038': 135,
  'mcu-039': 165,
  'fox-xmen-013': 137,
};

export function getMediaRuntime(media: MediaRow | string): number {
  const id = typeof media === 'string' ? media : media.id;
  if (id in RUNTIME_MINUTES) return RUNTIME_MINUTES[id];
  if (typeof media === 'string') return 120;
  if (media.type === 'movie') return 125;
  if (media.type === 'series') return 300;
  if (media.type === 'special') return 50;
  return 10;
}

export function formatDuration(totalMinutes: number): string {
  const rounded = Math.max(0, Math.round(totalMinutes));
  if (rounded < 60) return `${rounded}m`;
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function formatHoursShort(totalMinutes: number): string {
  const hours = totalMinutes / 60;
  if (hours < 10) return `${hours.toFixed(1)}h`;
  return `${Math.round(hours)}h`;
}

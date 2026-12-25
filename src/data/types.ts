export type MediaType = 'movie' | 'series' | 'special' | 'short';
export type TravelType = 'time' | 'multiverse' | 'both';
export type SagaKey = 'infinity' | 'multiverse' | 'none' | 'legacy_fox' | 'legacy_sony';
export type CanonKey = 'mcu_canon' | 'canon_debated' | 'multiverse_legacy';
export type DateCertainty = 'official' | 'estimated';
export type TravelFilter = 'all' | 'multiverse' | 'time' | 'post_credits' | 'none';

export interface MediaRow {
  id: string;
  chronological_order: number;
  title: string;
  type: MediaType;
  studio: string;
  canon_status: CanonKey;
  saga: SagaKey;
  phase: string | null;
  release_year: number;
  timeline_year_start: number | null;
  timeline_year_end: number | null;
  timeline_tag: string;
  date_certainty: DateCertainty;
  primary_earth: string;
  earths_visited: string[];
  has_time_travel: boolean;
  has_multiverse_travel: boolean;
  travel_event_ids: string[];
  post_credits_earth: string;
  poster_url: string;
  poster_source: string;
}

export interface TravelEventRow {
  event_id: string;
  media_id: string;
  travel_type: TravelType;
  travelers: string[];
  origin_earth: string;
  origin_year: number | 'unknown' | 'outside_time';
  origin_year_raw: string;
  destination_earth: string;
  destination_year: number | 'unknown' | 'outside_time';
  destination_year_raw: string;
  method: string;
  is_post_credits: boolean;
}

export interface PrerequisiteRow {
  media_id: string;
  title: string;
  prereq_count: number;
  direct_prereq_ids: string[];
  direct_prereq_titles: string[];
  reason: string;
}

export interface ValidationReport {
  mediaCount: number;
  eventCount: number;
  errors: string[];
  missingPosterIds: string[];
  duplicateIds: string[];
}

import { create } from 'zustand';
import type { CanonKey, MediaType, SagaKey, TravelFilter } from './data/types';

export interface FilterState {
  saga: SagaKey | 'all';
  phase: string; // 'all' | '1'..'6' | 'unphased'
  type: MediaType | 'all';
  studio: string; // 'all' | studio id
  canon_status: CanonKey | 'all';
  travel_type: TravelFilter;
}

const DEFAULT_FILTERS: FilterState = {
  saga: 'all',
  phase: 'all',
  type: 'all',
  studio: 'all',
  canon_status: 'all',
  travel_type: 'all',
};

interface TimelineStore {
  searchQuery: string;
  filters: FilterState;
  showMinorEarths: boolean;
  isOverviewMode: boolean;
  overviewBoldLines: boolean;
  overviewBoldPrereqs: boolean;
  selectedMediaId: string | null;
  hoveredMediaId: string | null;
  activeCharacter: string | null;
  isFiltersOpen: boolean;
  isLegendOpen: boolean;

  setSearchQuery: (q: string) => void;
  setFilter: <K extends keyof FilterState>(key: K, value: FilterState[K]) => void;
  clearFilters: () => void;
  setShowMinorEarths: (show: boolean) => void;
  toggleMinorEarths: () => void;
  toggleOverviewMode: () => void;
  toggleOverviewBoldLines: () => void;
  toggleOverviewBoldPrereqs: () => void;
  setSelectedMediaId: (id: string | null) => void;
  setHoveredMediaId: (id: string | null) => void;
  setActiveCharacter: (name: string | null) => void;
  setFiltersOpen: (open: boolean) => void;
  setLegendOpen: (open: boolean) => void;
  resetAll: () => void;
}

export const useTimelineStore = create<TimelineStore>((set) => ({
  searchQuery: '',
  filters: { ...DEFAULT_FILTERS },
  showMinorEarths: false,
  isOverviewMode: false,
  overviewBoldLines: false,
  overviewBoldPrereqs: false,
  selectedMediaId: null,
  hoveredMediaId: null,
  activeCharacter: null,
  isFiltersOpen: false,
  isLegendOpen: false,

  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setFilter: (key, value) =>
    set((s) => ({
      filters: { ...s.filters, [key]: value },
    })),
  clearFilters: () => set({ filters: { ...DEFAULT_FILTERS } }),
  setShowMinorEarths: (showMinorEarths) => set({ showMinorEarths }),
  toggleMinorEarths: () => set((s) => ({ showMinorEarths: !s.showMinorEarths })),
  toggleOverviewMode: () =>
    set((s) => ({
      isOverviewMode: !s.isOverviewMode,
      overviewBoldLines: !s.isOverviewMode ? false : s.overviewBoldLines,
      overviewBoldPrereqs: !s.isOverviewMode ? false : s.overviewBoldPrereqs,
    })),
  toggleOverviewBoldLines: () =>
    set((s) => ({
      overviewBoldLines: !s.overviewBoldLines,
      overviewBoldPrereqs: !s.overviewBoldLines ? s.overviewBoldPrereqs : false,
    })),
  toggleOverviewBoldPrereqs: () =>
    set((s) => ({ overviewBoldPrereqs: !s.overviewBoldPrereqs })),
  setSelectedMediaId: (selectedMediaId) => set({ selectedMediaId }),
  setHoveredMediaId: (hoveredMediaId) => set({ hoveredMediaId }),
  setActiveCharacter: (activeCharacter) => set({ activeCharacter }),
  setFiltersOpen: (isFiltersOpen) =>
    set((s) => ({
      isFiltersOpen,
      isLegendOpen: isFiltersOpen ? false : s.isLegendOpen,
    })),
  setLegendOpen: (isLegendOpen) =>
    set((s) => ({
      isLegendOpen,
      isFiltersOpen: isLegendOpen ? false : s.isFiltersOpen,
    })),
  resetAll: () =>
    set({
      searchQuery: '',
      filters: { ...DEFAULT_FILTERS },
      showMinorEarths: false,
      isOverviewMode: false,
      overviewBoldLines: false,
      overviewBoldPrereqs: false,
      selectedMediaId: null,
      hoveredMediaId: null,
      activeCharacter: null,
      isFiltersOpen: false,
      isLegendOpen: false,
    }),
}));

export function countActiveFilters(f: FilterState): number {
  let n = 0;
  if (f.saga !== 'all') n++;
  if (f.phase !== 'all') n++;
  if (f.type !== 'all') n++;
  if (f.studio !== 'all') n++;
  if (f.canon_status !== 'all') n++;
  if (f.travel_type !== 'all') n++;
  return n;
}

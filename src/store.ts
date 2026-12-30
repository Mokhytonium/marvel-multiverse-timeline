import { create } from 'zustand';
import type { CanonKey, MediaType, SagaKey, TravelFilter } from './data/types';
import type { OrderMode } from './lib/watchGraph';
import type { ThemeMode } from './lib/urlState';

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

const STORAGE_KEY = 'mmt:state:v1';

interface PersistedSlice {
  watchedIds: string[];
  orderMode: OrderMode;
  theme: ThemeMode;
  spoilerCutoffId: string | null;
}

function loadPersisted(): PersistedSlice {
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const fallback: PersistedSlice = {
    watchedIds: [],
    orderMode: 'chronological',
    theme: prefersDark ? 'dark' : 'light',
    spoilerCutoffId: null,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedSlice>;
    return {
      watchedIds: Array.isArray(parsed.watchedIds) ? parsed.watchedIds.filter((x) => typeof x === 'string') : [],
      orderMode: parsed.orderMode === 'release' ? 'release' : 'chronological',
      theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : fallback.theme,
      spoilerCutoffId: typeof parsed.spoilerCutoffId === 'string' ? parsed.spoilerCutoffId : null,
    };
  } catch {
    return fallback;
  }
}

function savePersisted(slice: PersistedSlice): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slice));
  } catch {
    // Ignore quota errors
  }
}

const initial = loadPersisted();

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

  // v2 Viral Checklist & Portfolio features
  watchedIds: string[];
  orderMode: OrderMode;
  theme: ThemeMode;
  spoilerCutoffId: string | null;
  isProgressOpen: boolean;
  isShareModalOpen: boolean;
  isTourActive: boolean;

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

  toggleWatched: (id: string) => void;
  markManyWatched: (ids: string[]) => void;
  unmarkManyWatched: (ids: string[]) => void;
  importWatched: (ids: string[]) => void;
  clearWatched: () => void;
  setOrderMode: (mode: OrderMode) => void;
  toggleOrderMode: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSpoilerCutoffId: (id: string | null) => void;
  setProgressOpen: (open: boolean) => void;
  setShareModalOpen: (open: boolean) => void;
  setTourActive: (active: boolean) => void;
  resetAll: () => void;
}

export const useTimelineStore = create<TimelineStore>((set, get) => {
  const persist = (patch?: Partial<PersistedSlice>) => {
    const s = get();
    savePersisted({
      watchedIds: patch?.watchedIds ?? s.watchedIds,
      orderMode: patch?.orderMode ?? s.orderMode,
      theme: patch?.theme ?? s.theme,
      spoilerCutoffId: patch?.spoilerCutoffId !== undefined ? patch.spoilerCutoffId : s.spoilerCutoffId,
    });
  };

  return {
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

    watchedIds: initial.watchedIds,
    orderMode: initial.orderMode,
    theme: initial.theme,
    spoilerCutoffId: initial.spoilerCutoffId,
    isProgressOpen: false,
    isShareModalOpen: false,
    isTourActive: false,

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

    toggleWatched: (id) =>
      set((s) => {
        const next = s.watchedIds.includes(id)
          ? s.watchedIds.filter((x) => x !== id)
          : [...s.watchedIds, id];
        persist({ watchedIds: next });
        return { watchedIds: next };
      }),
    markManyWatched: (ids) =>
      set((s) => {
        const setIds = new Set(s.watchedIds);
        for (const id of ids) setIds.add(id);
        const next = [...setIds];
        persist({ watchedIds: next });
        return { watchedIds: next };
      }),
    unmarkManyWatched: (ids) =>
      set((s) => {
        const drop = new Set(ids);
        const next = s.watchedIds.filter((id) => !drop.has(id));
        persist({ watchedIds: next });
        return { watchedIds: next };
      }),
    importWatched: (ids) =>
      set(() => {
        const next = [...new Set(ids)];
        persist({ watchedIds: next });
        return { watchedIds: next };
      }),
    clearWatched: () =>
      set(() => {
        persist({ watchedIds: [] });
        return { watchedIds: [] };
      }),
    setOrderMode: (orderMode) =>
      set(() => {
        persist({ orderMode });
        return { orderMode };
      }),
    toggleOrderMode: () =>
      set((s) => {
        const next: OrderMode = s.orderMode === 'chronological' ? 'release' : 'chronological';
        persist({ orderMode: next });
        return { orderMode: next };
      }),
    setTheme: (theme) =>
      set(() => {
        persist({ theme });
        return { theme };
      }),
    toggleTheme: () =>
      set((s) => {
        const next: ThemeMode = s.theme === 'light' ? 'dark' : 'light';
        persist({ theme: next });
        return { theme: next };
      }),
    setSpoilerCutoffId: (spoilerCutoffId) =>
      set(() => {
        persist({ spoilerCutoffId });
        return { spoilerCutoffId };
      }),
    setProgressOpen: (isProgressOpen) =>
      set((s) => ({
        isProgressOpen,
        isFiltersOpen: isProgressOpen ? false : s.isFiltersOpen,
        isLegendOpen: isProgressOpen ? false : s.isLegendOpen,
      })),
    setShareModalOpen: (isShareModalOpen) => set({ isShareModalOpen }),
    setTourActive: (isTourActive) => set({ isTourActive }),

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
        isTourActive: false,
      }),
  };
});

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

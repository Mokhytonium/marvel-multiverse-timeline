import { create } from 'zustand';
import type { CanonKey, MediaType, SagaKey, TravelFilter } from './data/types';
import type { OrderMode } from './lib/watchGraph';

export type ThemeMode = 'light' | 'dark';
export type AppViewMode = 'watchlist' | 'timeline';

export interface AppNotification {
  id: number;
  kind: 'rate_prompt' | 'info';
  message: string;
  mediaId?: string;
}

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
const ONBOARDING_KEY = 'mmt:onboarding:v1';

function loadHasSeenOnboarding(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(ONBOARDING_KEY) === '1';
  } catch {
    return true;
  }
}

function markOnboardingSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ONBOARDING_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

export interface PersistedSlice {
  watchedIds: string[];
  queueIds: string[];
  favoriteIds: string[];
  ratings: Record<string, number>;
  notes: Record<string, string>;
  watchedDates: Record<string, string>;
  orderMode: OrderMode;
  theme: ThemeMode;
  spoilerCutoffId: string | null;
  activeView: AppViewMode;
}

function loadPersisted(): PersistedSlice {
  const fallback: PersistedSlice = {
    watchedIds: [],
    queueIds: [],
    favoriteIds: [],
    ratings: {},
    notes: {},
    watchedDates: {},
    orderMode: 'chronological',
    theme: 'light',
    spoilerCutoffId: null,
    activeView: 'watchlist',
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedSlice>;
    return {
      watchedIds: Array.isArray(parsed.watchedIds)
        ? parsed.watchedIds.filter((x) => typeof x === 'string')
        : [],
      queueIds: Array.isArray(parsed.queueIds)
        ? parsed.queueIds.filter((x) => typeof x === 'string')
        : [],
      favoriteIds: Array.isArray(parsed.favoriteIds)
        ? parsed.favoriteIds.filter((x) => typeof x === 'string')
        : [],
      ratings:
        parsed.ratings && typeof parsed.ratings === 'object' ? parsed.ratings : {},
      notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
      watchedDates:
        parsed.watchedDates && typeof parsed.watchedDates === 'object'
          ? parsed.watchedDates
          : {},
      orderMode: parsed.orderMode === 'release' ? 'release' : 'chronological',
      theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : 'light',
      spoilerCutoffId:
        typeof parsed.spoilerCutoffId === 'string' ? parsed.spoilerCutoffId : null,
      activeView:
        parsed.activeView === 'timeline' || parsed.activeView === 'watchlist'
          ? parsed.activeView
          : 'watchlist',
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

const todayIso = () => new Date().toISOString().slice(0, 10);
const initial = loadPersisted();

interface TimelineStore {
  activeView: AppViewMode;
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

  // Watchlist-first Letterboxd / Trakt tracking
  watchedIds: string[];
  queueIds: string[];
  favoriteIds: string[];
  ratings: Record<string, number>;
  notes: Record<string, string>;
  watchedDates: Record<string, string>;
  orderMode: OrderMode;
  theme: ThemeMode;
  spoilerCutoffId: string | null;
  isProgressOpen: boolean;
  isTourActive: boolean;
  isOnboardingOpen: boolean;
  recOffset: number;
  notification: AppNotification | null;

  setActiveView: (view: AppViewMode) => void;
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
  toggleQueue: (id: string) => void;
  toggleFavorite: (id: string) => void;
  setRating: (id: string, rating: number) => void;
  setNote: (id: string, note: string) => void;
  markManyWatched: (ids: string[]) => void;
  unmarkManyWatched: (ids: string[]) => void;
  importWatched: (ids: string[]) => void;
  importBackup: (data: Partial<PersistedSlice>) => void;
  clearWatched: () => void;
  setOrderMode: (mode: OrderMode) => void;
  toggleOrderMode: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSpoilerCutoffId: (id: string | null) => void;
  setProgressOpen: (open: boolean) => void;
  setTourActive: (active: boolean) => void;
  setOnboardingOpen: (open: boolean) => void;
  completeOnboarding: () => void;
  nextRecOffset: () => void;
  showNotification: (n: Omit<AppNotification, 'id'>) => void;
  clearNotification: () => void;
  resetAll: () => void;
}

export const useTimelineStore = create<TimelineStore>((set, get) => {
  const persist = (patch?: Partial<PersistedSlice>) => {
    const s = get();
    savePersisted({
      watchedIds: patch?.watchedIds ?? s.watchedIds,
      queueIds: patch?.queueIds ?? s.queueIds,
      favoriteIds: patch?.favoriteIds ?? s.favoriteIds,
      ratings: patch?.ratings ?? s.ratings,
      notes: patch?.notes ?? s.notes,
      watchedDates: patch?.watchedDates ?? s.watchedDates,
      orderMode: patch?.orderMode ?? s.orderMode,
      theme: patch?.theme ?? s.theme,
      spoilerCutoffId:
        patch?.spoilerCutoffId !== undefined ? patch.spoilerCutoffId : s.spoilerCutoffId,
      activeView: patch?.activeView ?? s.activeView,
    });
  };

  return {
    activeView: initial.activeView,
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
    queueIds: initial.queueIds,
    favoriteIds: initial.favoriteIds,
    ratings: initial.ratings,
    notes: initial.notes,
    watchedDates: initial.watchedDates,
    orderMode: initial.orderMode,
    theme: initial.theme,
    spoilerCutoffId: initial.spoilerCutoffId,
    isProgressOpen: false,
    isTourActive: false,
    isOnboardingOpen: !loadHasSeenOnboarding(),
    recOffset: 0,
    notification: null,

    setActiveView: (activeView) =>
      set(() => {
        persist({ activeView });
        return { activeView };
      }),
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
        const removing = s.watchedIds.includes(id);
        const next = removing
          ? s.watchedIds.filter((x) => x !== id)
          : [...s.watchedIds, id];
        const nextQueue = removing ? s.queueIds : s.queueIds.filter((x) => x !== id);
        const nextDates = { ...s.watchedDates };
        if (removing) delete nextDates[id];
        else if (!nextDates[id]) nextDates[id] = todayIso();
        persist({ watchedIds: next, queueIds: nextQueue, watchedDates: nextDates });
        return { watchedIds: next, queueIds: nextQueue, watchedDates: nextDates };
      }),
    toggleQueue: (id) =>
      set((s) => {
        const next = s.queueIds.includes(id)
          ? s.queueIds.filter((x) => x !== id)
          : [...s.queueIds, id];
        persist({ queueIds: next });
        return { queueIds: next };
      }),
    toggleFavorite: (id) =>
      set((s) => {
        const next = s.favoriteIds.includes(id)
          ? s.favoriteIds.filter((x) => x !== id)
          : [...s.favoriteIds, id];
        persist({ favoriteIds: next });
        return { favoriteIds: next };
      }),
    setRating: (id, rating) =>
      set((s) => {
        const nextRatings = { ...s.ratings };
        if (rating <= 0 || nextRatings[id] === rating) delete nextRatings[id];
        else nextRatings[id] = Math.min(5, Math.max(0.5, rating));
        persist({ ratings: nextRatings });
        return { ratings: nextRatings };
      }),
    setNote: (id, note) =>
      set((s) => {
        const nextNotes = { ...s.notes };
        if (!note.trim()) delete nextNotes[id];
        else nextNotes[id] = note;
        persist({ notes: nextNotes });
        return { notes: nextNotes };
      }),
    markManyWatched: (ids) =>
      set((s) => {
        const setIds = new Set(s.watchedIds);
        const nextDates = { ...s.watchedDates };
        const date = todayIso();
        for (const id of ids) {
          setIds.add(id);
          if (!nextDates[id]) nextDates[id] = date;
        }
        const next = [...setIds];
        const nextQueue = s.queueIds.filter((id) => !setIds.has(id));
        persist({ watchedIds: next, queueIds: nextQueue, watchedDates: nextDates });
        return { watchedIds: next, queueIds: nextQueue, watchedDates: nextDates };
      }),
    unmarkManyWatched: (ids) =>
      set((s) => {
        const drop = new Set(ids);
        const next = s.watchedIds.filter((id) => !drop.has(id));
        const nextDates = { ...s.watchedDates };
        for (const id of ids) delete nextDates[id];
        persist({ watchedIds: next, watchedDates: nextDates });
        return { watchedIds: next, watchedDates: nextDates };
      }),
    importWatched: (ids) =>
      set(() => {
        const next = [...new Set(ids)];
        persist({ watchedIds: next });
        return { watchedIds: next };
      }),
    importBackup: (data) =>
      set((s) => {
        const patch: Partial<PersistedSlice> = {
          watchedIds: Array.isArray(data.watchedIds) ? [...new Set(data.watchedIds)] : s.watchedIds,
          queueIds: Array.isArray(data.queueIds) ? [...new Set(data.queueIds)] : s.queueIds,
          favoriteIds: Array.isArray(data.favoriteIds) ? [...new Set(data.favoriteIds)] : s.favoriteIds,
          ratings: data.ratings && typeof data.ratings === 'object' ? data.ratings : s.ratings,
          notes: data.notes && typeof data.notes === 'object' ? data.notes : s.notes,
          watchedDates:
            data.watchedDates && typeof data.watchedDates === 'object'
              ? data.watchedDates
              : s.watchedDates,
        };
        persist(patch);
        return patch;
      }),
    clearWatched: () =>
      set(() => {
        persist({ watchedIds: [], watchedDates: {} });
        return { watchedIds: [], watchedDates: {} };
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
    setTourActive: (isTourActive) => set({ isTourActive }),
    setOnboardingOpen: (isOnboardingOpen) =>
      set((s) => ({
        isOnboardingOpen,
        isLegendOpen: isOnboardingOpen ? false : s.isLegendOpen,
        isFiltersOpen: isOnboardingOpen ? false : s.isFiltersOpen,
      })),
    completeOnboarding: () => {
      markOnboardingSeen();
      set({ isOnboardingOpen: false });
    },
    nextRecOffset: () => set((s) => ({ recOffset: s.recOffset + 1 })),
    showNotification: (n) => set({ notification: { ...n, id: Date.now() } }),
    clearNotification: () => set({ notification: null }),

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

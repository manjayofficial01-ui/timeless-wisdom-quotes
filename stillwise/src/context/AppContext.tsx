import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from 'react';
import { EMPTY_EDITORIAL, buildCatalog, findQuote, type Catalog } from '../lib/catalog';
import { isDiscoverable } from '../lib/engine';
import { newRequestId } from '../lib/random';
import * as repo from '../lib/repo';
import { subscribe } from '../lib/sync';
import type {
  EditorialState,
  FavoriteRecord,
  Filters,
  HistoryRecord,
  MoodId,
  Preferences,
  TranslationRecord
} from '../types';

export interface ExhaustedState {
  scope: 'all' | 'filtered';
  remaining: number;
}

interface AppContextValue {
  ready: boolean;
  error: string | null;
  catalog: Catalog;
  prefs: Preferences;
  filters: Filters;
  history: HistoryRecord[];
  historyIds: Set<string>;
  favorites: FavoriteRecord[];
  notes: Record<string, string>;
  translations: Record<string, TranslationRecord>;
  currentQuoteId: string | null;
  editorial: EditorialState;
  busy: boolean;
  exhausted: ExhaustedState | null;
  next: () => Promise<void>;
  toggleFavorite: (quoteId: string) => Promise<boolean>;
  updatePrefs: (patch: Partial<Preferences>) => Promise<void>;
  setFilters: (filters: Filters) => void;
  setMood: (mood: MoodId | null) => void;
  toggleCategoryFilter: (categoryId: string) => void;
  clearFilters: () => void;
  openQuote: (quoteId: string, origin?: 'author' | 'shared' | 'favorites') => Promise<void>;
  saveEditorial: (next: EditorialState) => Promise<void>;
  saveNote: (quoteId: string, text: string) => Promise<void>;
  saveTranslationEntry: (record: TranslationRecord) => Promise<void>;
  reload: () => Promise<void>;
  exportData: () => Promise<repo.ExportBundle>;
  erase: () => Promise<void>;
  isFavorite: (quoteId: string) => boolean;
  dismissExhausted: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const EMPTY_FILTERS: Filters = { mood: null, categoryIds: [] };
const MOOD_STORAGE_KEY = 'stillwise:mood';

function applyPreferences(prefs: Preferences): void {
  const root = document.documentElement;
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  const dark = prefs.appearance === 'dark' || (prefs.appearance === 'auto' && prefersDark);
  root.dataset.theme = dark ? 'dark' : 'light';
  root.dataset.textSize = prefs.textSize;
  root.dataset.motion = prefs.reduceMotion ? 'reduce' : 'system';
  root.dataset.images = prefs.imageFree ? 'off' : 'on';
  try {
    localStorage.setItem(
      'stillwise:boot',
      JSON.stringify({
        appearance: prefs.appearance,
        textSize: prefs.textSize,
        reduceMotion: prefs.reduceMotion
      })
    );
  } catch {
    /* the mirror is an optimisation only */
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editorial, setEditorial] = useState<EditorialState>(EMPTY_EDITORIAL);
  const [prefs, setPrefs] = useState<Preferences>(repo.DEFAULT_PREFERENCES);
  const [filters, setFiltersState] = useState<Filters>(EMPTY_FILTERS);
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [favorites, setFavorites] = useState<FavoriteRecord[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [translations, setTranslations] = useState<Record<string, TranslationRecord>>({});
  const [currentQuoteId, setCurrentQuoteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [exhausted, setExhausted] = useState<ExhaustedState | null>(null);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const catalog = useMemo(() => buildCatalog(editorial), [editorial]);

  const reload = useCallback(async () => {
    const [nextPrefs, nextHistory, nextFavorites, nextNotes, nextTranslations, nextEditorial] =
      await Promise.all([
        repo.getPreferences(),
        repo.getHistory(),
        repo.getFavorites(),
        repo.getNotes(),
        repo.getTranslations(),
        repo.getEditorial()
      ]);
    setPrefs(nextPrefs);
    setHistory(nextHistory);
    setFavorites(nextFavorites);
    setNotes(Object.fromEntries(nextNotes.map((note) => [note.quoteId, note.text])));
    setTranslations(
      Object.fromEntries(
        nextTranslations.map((entry) => [repo.translationId(entry.quoteId, entry.languageKey), entry])
      )
    );
    setEditorial(nextEditorial);
  }, []);

  // Boot: hydrate, then make sure a quotation is on screen without onboarding.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [nextEditorial, nextPrefs] = await Promise.all([repo.getEditorial(), repo.getPreferences()]);
        const bootCatalog = buildCatalog(nextEditorial);
        const [nextHistory, nextFavorites, nextNotes, nextTranslations, discovery] =
          await Promise.all([
            repo.getHistory(),
            repo.getFavorites(),
            repo.getNotes(),
            repo.getTranslations(),
            repo.getDiscoveryState()
          ]);

        let current = findQuote(bootCatalog, discovery.currentQuoteId);
        if (!current || !isDiscoverable(current)) {
          const guestId = await repo.getGuestId();
          const result = await repo.serveNext({
            catalog: bootCatalog,
            filters: EMPTY_FILTERS,
            preferredCategoryIds: nextPrefs.preferredCategoryIds,
            requestId: `initial-${guestId}`,
            origin: 'initial'
          });
          current = findQuote(bootCatalog, result.quoteId ?? null);
        }

        if (cancelled) return;
        setEditorial(nextEditorial);
        setPrefs(nextPrefs);
        setHistory(nextHistory);
        setFavorites(nextFavorites);
        setNotes(Object.fromEntries(nextNotes.map((note) => [note.quoteId, note.text])));
        setTranslations(
          Object.fromEntries(
            nextTranslations.map((entry) => [
              repo.translationId(entry.quoteId, entry.languageKey),
              entry
            ])
          )
        );
        setCurrentQuoteId(current?.id ?? null);
        if (nextPrefs.rememberMood) {
          try {
            const stored = sessionStorage.getItem(MOOD_STORAGE_KEY) as MoodId | null;
            if (stored) setFiltersState((prev) => ({ ...prev, mood: stored }));
          } catch {
            /* ignore */
          }
        }
        applyPreferences(nextPrefs);
        setReady(true);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Timeless Wisdom Quotes could not open its local library. Private browsing may be blocking storage.'
          );
          setReady(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep several tabs in step.
  useEffect(() => subscribe(() => void reload()), [reload]);

  // Follow the system appearance when the reader chose "automatic".
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media) return;
    const handler = () => applyPreferences(prefs);
    media.addEventListener('change', handler);
    return () => media.removeEventListener('change', handler);
  }, [prefs]);

  const next = useCallback(async () => {
    setBusy(true);
    try {
      const result = await repo.serveNext({
        catalog,
        filters: filtersRef.current,
        preferredCategoryIds: prefs.preferredCategoryIds,
        requestId: newRequestId(),
        origin: 'discovery'
      });
      if (result.status === 'served' && result.quoteId) {
        setCurrentQuoteId(result.quoteId);
        setExhausted(null);
      } else {
        setExhausted({ scope: result.scope ?? 'all', remaining: result.remaining ?? 0 });
      }
      await reload();
    } finally {
      setBusy(false);
    }
  }, [catalog, prefs.preferredCategoryIds, reload]);

  const toggleFavorite = useCallback(
    async (quoteId: string) => {
      const saved = await repo.toggleFavorite(quoteId);
      await reload();
      return saved;
    },
    [reload]
  );

  const updatePrefs = useCallback(
    async (patch: Partial<Preferences>) => {
      const merged = { ...prefs, ...patch };
      setPrefs(merged);
      applyPreferences(merged);
      await repo.savePreferences(merged);
      if (patch.rememberMood === false) {
        try {
          sessionStorage.removeItem(MOOD_STORAGE_KEY);
        } catch {
          /* ignore */
        }
      }
    },
    [prefs]
  );

  const setFilters = useCallback((nextFilters: Filters) => {
    setFiltersState(nextFilters);
  }, []);

  const setMood = useCallback(
    (mood: MoodId | null) => {
      setFiltersState((prev) => {
        const nextFilters = { ...prev, mood };
        if (prefs.rememberMood) {
          try {
            if (mood) sessionStorage.setItem(MOOD_STORAGE_KEY, mood);
            else sessionStorage.removeItem(MOOD_STORAGE_KEY);
          } catch {
            /* ignore */
          }
        }
        return nextFilters;
      });
    },
    [prefs.rememberMood]
  );

  const toggleCategoryFilter = useCallback((categoryId: string) => {
    setFiltersState((prev) => {
      const exists = prev.categoryIds.includes(categoryId);
      return {
        ...prev,
        categoryIds: exists
          ? prev.categoryIds.filter((id) => id !== categoryId)
          : [...prev.categoryIds, categoryId]
      };
    });
  }, []);

  const clearFilters = useCallback(() => {
    setFiltersState(EMPTY_FILTERS);
    try {
      sessionStorage.removeItem(MOOD_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const openQuote = useCallback(
    async (quoteId: string, origin: 'author' | 'shared' | 'favorites' = 'shared') => {
      // Intentional shared links are not new discoveries.
      if (origin === 'author') {
        await repo.markServed(quoteId, `author-${quoteId}`, 'author');
      }
      if (origin !== 'shared') {
        await repo.resumeCurrent(quoteId);
        setCurrentQuoteId(quoteId);
      }
      await reload();
    },
    [reload]
  );

  const saveEditorial = useCallback(
    async (nextEditorial: EditorialState) => {
      await repo.saveEditorial(nextEditorial);
      setEditorial(nextEditorial);
      await reload();
    },
    [reload]
  );

  const saveNote = useCallback(
    async (quoteId: string, text: string) => {
      await repo.setNote(quoteId, text);
      await reload();
    },
    [reload]
  );

  const saveTranslationEntry = useCallback(
    async (record: TranslationRecord) => {
      await repo.saveTranslation(record);
      await reload();
    },
    [reload]
  );

  const exportData = useCallback(() => repo.exportAll(), []);

  const erase = useCallback(async () => {
    await repo.eraseLocalData();
    setCurrentQuoteId(null);
    setHistory([]);
    setFavorites([]);
    setNotes({});
    setTranslations({});
    setExhausted(null);
    window.location.reload();
  }, []);

  const historyIds = useMemo(() => new Set(history.map((row) => row.quoteId)), [history]);
  const favoriteIds = useMemo(() => new Set(favorites.map((row) => row.quoteId)), [favorites]);

  const value: AppContextValue = {
    ready,
    error,
    catalog,
    prefs,
    filters,
    history,
    historyIds,
    favorites,
    notes,
    translations,
    currentQuoteId,
    editorial,
    busy,
    exhausted,
    next,
    toggleFavorite,
    updatePrefs,
    setFilters,
    setMood,
    toggleCategoryFilter,
    clearFilters,
    openQuote,
    saveEditorial,
    saveNote,
    saveTranslationEntry,
    reload,
    exportData,
    erase,
    isFavorite: useCallback((quoteId: string) => favoriteIds.has(quoteId), [favoriteIds]),
    dismissExhausted: useCallback(() => setExhausted(null), [])
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}

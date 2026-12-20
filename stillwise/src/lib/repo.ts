import type {
  DiscoveryState,
  EditorialState,
  FavoriteRecord,
  Filters,
  HistoryRecord,
  NoteRecord,
  Preferences,
  ServeResult,
  TranslationRecord
} from '../types';
import { EMPTY_EDITORIAL, type Catalog } from './catalog';
import { destroyDb, getAllByUser, getMeta, openDb, request, setMeta, transactionDone } from './db';
import { selectNext } from './engine';
import { newRequestId, type Rng } from './random';
import { broadcast } from './sync';

export const DEFAULT_PREFERENCES: Preferences = {
  appearance: 'auto',
  textSize: 'default',
  imageFree: false,
  reduceMotion: false,
  preferredCategoryIds: [],
  language: 'en',
  rememberMood: false,
  translationLanguageKey: null,
  translationLanguageName: null
};

/* ------------------------------------------------------------------ *
 * Serialised writes — rapid Next clicks must never race each other.
 * ------------------------------------------------------------------ */

let queue: Promise<unknown> = Promise.resolve();

function serialize<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

/* ------------------------------------------------------------------ *
 * Identity and preferences
 * ------------------------------------------------------------------ */

/**
 * Persistent anonymous identity, created once and stored locally.
 * Creation happens inside a single IndexedDB transaction so concurrent
 * callers and tabs cannot generate competing identities.
 */
export async function getGuestId(): Promise<string> {
  const existing = await getMeta<string>('guestId');
  if (existing) return existing;

  const db = await openDb();
  return new Promise<string>((resolve, reject) => {
    const tx = db.transaction('meta', 'readwrite');
    const store = tx.objectStore('meta');
    let id = '';
    const read = store.get('guestId');
    read.onsuccess = () => {
      const row = read.result as { key: string; value: string } | undefined;
      id = row?.value || newRequestId();
      if (!row?.value) store.put({ key: 'guestId', value: id });
    };
    read.onerror = () => reject(read.error ?? new Error('Could not read the guest identity.'));
    tx.oncomplete = () => resolve(id);
    tx.onerror = () => reject(tx.error ?? new Error('Could not store the guest identity.'));
  });
}

export async function getPreferences(): Promise<Preferences> {
  const stored = await getMeta<Preferences>('preferences');
  return { ...DEFAULT_PREFERENCES, ...(stored ?? {}) };
}

export async function savePreferences(preferences: Preferences): Promise<void> {
  await setMeta('preferences', preferences);
  broadcast();
}

export async function getDiscoveryState(): Promise<DiscoveryState> {
  return (await getMeta<DiscoveryState>('discoveryState')) ?? { currentQuoteId: null, updatedAt: null };
}

async function setDiscoveryState(quoteId: string | null): Promise<void> {
  const state: DiscoveryState = { currentQuoteId: quoteId, updatedAt: new Date().toISOString() };
  await setMeta('discoveryState', state);
}

/* ------------------------------------------------------------------ *
 * History and discovery
 * ------------------------------------------------------------------ */

export async function getHistory(): Promise<HistoryRecord[]> {
  const userId = await getGuestId();
  return getAllByUser<HistoryRecord>('history', userId);
}

async function addHistory(record: HistoryRecord): Promise<boolean> {
  const db = await openDb();
  const tx = db.transaction('history', 'readwrite');
  const done = transactionDone(tx).catch(() => undefined);
  try {
    await request(tx.objectStore('history').add(record));
  } catch {
    return false; // unique constraint: already served, or request already handled
  }
  await done;
  return true;
}

export interface ServeOptions {
  catalog: Catalog;
  filters: Filters;
  preferredCategoryIds: string[];
  requestId: string;
  origin?: HistoryRecord['origin'];
  rng?: Rng;
}

/**
 * Serve the next previously unseen quotation.
 *
 * Idempotent for a given requestId, serialised within the tab, and protected
 * by unique database constraints across tabs and devices.
 */
export async function serveNext(options: ServeOptions): Promise<ServeResult> {
  return serialize(async () => {
    const userId = await getGuestId();
    const origin = options.origin ?? 'discovery';

    for (let attempt = 0; attempt < 8; attempt += 1) {
      const history = await getAllByUser<HistoryRecord>('history', userId);
      const already = history.find((row) => row.requestId === options.requestId);
      if (already) {
        return { status: 'served', quoteId: already.quoteId };
      }

      const selection = selectNext({
        quotes: options.catalog.quotes,
        authors: options.catalog.authors,
        historyIds: new Set(history.map((row) => row.quoteId)),
        recentQuoteIds: history.map((row) => row.quoteId).reverse(),
        filters: options.filters,
        preferredCategoryIds: options.preferredCategoryIds,
        rng: options.rng
      });

      if (selection.status !== 'ok' || !selection.quote) {
        return {
          status: selection.status === 'ok' ? 'exhausted' : selection.status,
          scope: selection.status === 'exhausted' ? 'all' : 'filtered',
          remaining: selection.unseenAll
        };
      }

      const record: HistoryRecord = {
        userId,
        quoteId: selection.quote.id,
        servedAt: new Date().toISOString(),
        requestId: options.requestId,
        origin
      };

      if (await addHistory(record)) {
        await setDiscoveryState(selection.quote.id);
        broadcast();
        return {
          status: 'served',
          quoteId: selection.quote.id,
          remaining: selection.remaining
        };
      }
      // Another tab served this quotation first — re-read history and retry.
    }

    return { status: 'exhausted', scope: 'all', reason: 'contention' };
  });
}

/**
 * Record an intentionally opened quotation (for example from an author page).
 * Never creates a duplicate and never resets anything.
 */
export async function markServed(
  quoteId: string,
  requestId: string,
  origin: HistoryRecord['origin'] = 'author'
): Promise<void> {
  await serialize(async () => {
    const userId = await getGuestId();
    await addHistory({
      userId,
      quoteId,
      servedAt: new Date().toISOString(),
      requestId,
      origin
    });
    broadcast();
  });
}

/** Restore the reading state without serving anything new. */
export async function resumeCurrent(quoteId: string): Promise<void> {
  await setDiscoveryState(quoteId);
  broadcast();
}

/* ------------------------------------------------------------------ *
 * Favorites and notes
 * ------------------------------------------------------------------ */

export async function getFavorites(): Promise<FavoriteRecord[]> {
  const userId = await getGuestId();
  return getAllByUser<FavoriteRecord>('favorites', userId);
}

export async function toggleFavorite(quoteId: string): Promise<boolean> {
  return serialize(async () => {
    const userId = await getGuestId();
    const id = `${userId}:${quoteId}`;
    const db = await openDb();

    const readTx = db.transaction('favorites', 'readonly');
    const existing = await request<FavoriteRecord | undefined>(
      readTx.objectStore('favorites').get(id)
    );

    const tx = db.transaction('favorites', 'readwrite');
    const store = tx.objectStore('favorites');
    const done = transactionDone(tx).catch(() => undefined);
    if (existing) {
      store.delete(id);
    } else {
      store.put({ id, userId, quoteId, savedAt: new Date().toISOString() } satisfies FavoriteRecord);
    }
    await done;
    broadcast();
    return !existing;
  });
}

export async function getNotes(): Promise<NoteRecord[]> {
  const userId = await getGuestId();
  const db = await openDb();
  const tx = db.transaction('notes', 'readonly');
  const rows = await request<NoteRecord[]>(tx.objectStore('notes').getAll());
  return rows.filter((row) => row.userId === userId);
}

export async function setNote(quoteId: string, text: string): Promise<void> {
  await serialize(async () => {
    const userId = await getGuestId();
    const db = await openDb();
    const tx = db.transaction('notes', 'readwrite');
    const store = tx.objectStore('notes');
    const id = `${userId}:${quoteId}`;
    const done = transactionDone(tx).catch(() => undefined);
    if (!text.trim()) {
      store.delete(id);
    } else {
      store.put({
        id,
        userId,
        quoteId,
        text: text.trim(),
        updatedAt: new Date().toISOString()
      } satisfies NoteRecord);
    }
    await done;
    broadcast();
  });
}

/* ------------------------------------------------------------------ *
 * Translation cache
 * ------------------------------------------------------------------ */

export function translationId(quoteId: string, languageKey: string): string {
  return `${quoteId}|${languageKey}`;
}

export async function getTranslations(): Promise<TranslationRecord[]> {
  const db = await openDb();
  const tx = db.transaction('translations', 'readonly');
  return request<TranslationRecord[]>(tx.objectStore('translations').getAll());
}

export async function saveTranslation(record: TranslationRecord): Promise<void> {
  await serialize(async () => {
    const db = await openDb();
    const tx = db.transaction('translations', 'readwrite');
    tx.objectStore('translations').put(record);
    await transactionDone(tx);
    broadcast();
  });
}

/* ------------------------------------------------------------------ *
 * Editorial record (local administrative dashboard)
 * ------------------------------------------------------------------ */

export async function getEditorial(): Promise<EditorialState> {
  const stored = await getMeta<EditorialState>('editorial');
  return { ...EMPTY_EDITORIAL, ...(stored ?? {}) };
}

export async function saveEditorial(next: EditorialState): Promise<void> {
  await setMeta('editorial', next);
  broadcast();
}

/* ------------------------------------------------------------------ *
 * Data portability and erasure
 * ------------------------------------------------------------------ */

export interface ExportBundle {
  app: 'timeless-wisdom-quotes';
  version: 2;
  exportedAt: string;
  guestId: string;
  preferences: Preferences;
  discoveryState: DiscoveryState;
  history: HistoryRecord[];
  favorites: FavoriteRecord[];
  notes: NoteRecord[];
  translations: TranslationRecord[];
}

export async function exportAll(): Promise<ExportBundle> {
  const [guestId, preferences, discoveryState, history, favorites, notes, translations] =
    await Promise.all([
      getGuestId(),
      getPreferences(),
      getDiscoveryState(),
      getHistory(),
      getFavorites(),
      getNotes(),
      getTranslations()
    ]);
  return {
    app: 'timeless-wisdom-quotes',
    version: 2,
    exportedAt: new Date().toISOString(),
    guestId,
    preferences,
    discoveryState,
    history,
    favorites,
    notes,
    translations
  };
}

/** Explicit, user-initiated erasure. Never called implicitly. */
export async function eraseLocalData(): Promise<void> {
  await destroyDb();
  try {
    localStorage.removeItem('stillwise:boot');
  } catch {
    /* ignore */
  }
  broadcast();
}

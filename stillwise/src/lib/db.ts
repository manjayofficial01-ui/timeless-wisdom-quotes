/**
 * IndexedDB access layer.
 *
 * Stores mirror the relational model in the blueprint (§13):
 *   meta       key/value — guest identity, preferences, discovery state, editorial record
 *   history    one row per quotation served to a reader (unique user+quote, unique user+request)
 *   favorites     one row per saved quotation (unique user+quote)
 *   notes         private reflection notes attached to saved quotations
 *   translations  cached machine translations keyed by quotation + language
 */

export const DB_NAME = 'stillwise';
export const DB_VERSION = 2;

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this environment.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta', { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains('history')) {
        const store = db.createObjectStore('history', { keyPath: 'id', autoIncrement: true });
        store.createIndex('byUserQuote', ['userId', 'quoteId'], { unique: true });
        store.createIndex('byUserRequest', ['userId', 'requestId'], { unique: true });
        store.createIndex('byUser', 'userId', { unique: false });
      }
      if (!db.objectStoreNames.contains('favorites')) {
        const store = db.createObjectStore('favorites', { keyPath: 'id' });
        store.createIndex('byUserQuote', ['userId', 'quoteId'], { unique: true });
        store.createIndex('byUser', 'userId', { unique: false });
      }
      if (!db.objectStoreNames.contains('notes')) {
        db.createObjectStore('notes', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('translations')) {
        const store = db.createObjectStore('translations', { keyPath: 'id' });
        store.createIndex('byQuote', 'quoteId', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open the database.'));
    request.onblocked = () => reject(new Error('The database is blocked by another tab.'));
  });
  return dbPromise;
}

export function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed.'));
  });
}

export function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Transaction failed.'));
    tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted.'));
  });
}

export async function getMeta<T>(key: string): Promise<T | null> {
  const db = await openDb();
  const tx = db.transaction('meta', 'readonly');
  const row = await request<{ key: string; value: T } | undefined>(tx.objectStore('meta').get(key));
  return row ? row.value : null;
}

export async function setMeta<T>(key: string, value: T): Promise<void> {
  const db = await openDb();
  const tx = db.transaction('meta', 'readwrite');
  tx.objectStore('meta').put({ key, value });
  await transactionDone(tx);
}

/** Read every row of a store that belongs to one reader, in insertion order. */
export async function getAllByUser<T>(
  storeName: 'history' | 'favorites',
  userId: string
): Promise<T[]> {
  const db = await openDb();
  const tx = db.transaction(storeName, 'readonly');
  const index = tx.objectStore(storeName).index('byUser');
  return request<T[]>(index.getAll(userId));
}

/** Test helper: close and delete the database so each test starts clean. */
export async function destroyDb(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    db.close();
    dbPromise = null;
  }
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('Could not delete the database.'));
    req.onblocked = () => resolve();
  });
}

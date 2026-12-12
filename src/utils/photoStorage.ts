const DB_NAME = 'broad_lines_photos_db';
const STORE_NAME = 'sheet_photos';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openPhotoDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

export async function saveSheetPhoto(id: string, dataUrl: string): Promise<void> {
  const db = await openPhotoDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(dataUrl, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadSheetPhotos(ids: string[]): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  if (ids.length === 0) return result;
  const db = await openPhotoDb();
  if (!db) return result;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      let remaining = ids.length;

      ids.forEach((id) => {
        const req = store.get(id);
        req.onsuccess = () => {
          if (typeof req.result === 'string') {
            result[id] = req.result;
          }
          remaining -= 1;
          if (remaining === 0) resolve(result);
        };
        req.onerror = () => {
          remaining -= 1;
          if (remaining === 0) resolve(result);
        };
      });
    } catch {
      resolve(result);
    }
  });
}

/**
 * Deletes all stored photo blobs except those explicitly referenced by keepIds.
 * Keeps IndexedDB lean across matches and prevents unbounded storage growth.
 */
export async function pruneUnusedSheetPhotos(keepIds: Set<string>): Promise<void> {
  const db = await openPhotoDb();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const keysReq = store.getAllKeys();
      keysReq.onsuccess = () => {
        const keys = keysReq.result;
        for (const key of keys) {
          if (typeof key === 'string' && !keepIds.has(key)) {
            store.delete(key);
          }
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

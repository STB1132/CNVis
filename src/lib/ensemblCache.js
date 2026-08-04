// IndexedDB-backed cache for Ensembl REST API responses.
// Each unique region+feature is fetched once, then served from local storage
// on every subsequent visit — including across sessions — so navigation is instant.

const DB_NAME = 'cnv-ensembl-cache';
const STORE = 'regions';
const DB_VERSION = 1;

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function cacheKey(parts) {
  return parts.join('|');
}

export async function getCached(key) {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function setCached(key, value) {
  try {
    const db = await openDB();
    await new Promise((resolve) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // cache failures are non-fatal
  }
}

export function buildKey(genome, chr, start, end, feature, includeNonCoding) {
  return cacheKey([genome, chr, start, end, feature, includeNonCoding ? 'nc' : 'pc']);
}
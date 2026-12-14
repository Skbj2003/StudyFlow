const IDB_DB_NAME = 'studyflow_local_sqlite';
const IDB_STORE_NAME = 'database_files';
const IDB_KEY = 'studyflow.db';

export function loadBytesFromIndexedDb(): Promise<Uint8Array | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const req = indexedDB.open(IDB_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
        db.createObjectStore(IDB_STORE_NAME);
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(IDB_STORE_NAME, 'readonly');
      const getReq = tx.objectStore(IDB_STORE_NAME).get(IDB_KEY);
      getReq.onsuccess = () => {
        const res = getReq.result;
        resolve(res instanceof Uint8Array ? res : res ? new Uint8Array(res) : null);
      };
      getReq.onerror = () => resolve(null);
    };
    req.onerror = () => resolve(null);
  });
}

export function saveBytesToIndexedDb(bytes: Uint8Array): Promise<void> {
  if (typeof indexedDB === 'undefined') return Promise.resolve();
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
        db.createObjectStore(IDB_STORE_NAME);
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
      tx.objectStore(IDB_STORE_NAME).put(bytes, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed saving SQLite DB to IndexedDB'));
    };
    req.onerror = () => reject(req.error ?? new Error('Failed opening IndexedDB'));
  });
}

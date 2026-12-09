// Постоянное локальное хранилище на IndexedDB + Экспорт/Импорт бэкапа

const DB_NAME = 'mylifeapp_db';
const DB_VERSION = 1;
const STORES = ['meta', 'unitProgress', 'freeChats', 'schedule', 'activity'];

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const name of STORES) {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name);
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export async function idbGet(storeName, key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function idbSet(storeName, key, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbDelete(storeName, key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbGetAllEntries(storeName) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const keysReq = store.getAllKeys();
    const valsReq = store.getAll();
    tx.oncomplete = () => {
      const out = {};
      keysReq.result.forEach((k, i) => {
        out[k] = valsReq.result[i];
      });
      resolve(out);
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function exportBackupJSON() {
  const dump = {
    version: 1,
    exportedAt: new Date().toISOString(),
    stores: {}
  };
  for (const name of STORES) {
    dump.stores[name] = await idbGetAllEntries(name);
  }
  return JSON.stringify(dump, null, 2);
}

export async function importBackupJSON(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || !parsed.stores || typeof parsed.stores !== 'object') {
    throw new Error('Неверный формат файла бэкапа');
  }
  const db = await openDB();
  for (const name of STORES) {
    if (!parsed.stores[name]) continue;
    await new Promise((resolve, reject) => {
      const tx = db.transaction(name, 'readwrite');
      const st = tx.objectStore(name);
      st.clear();
      for (const [k, v] of Object.entries(parsed.stores[name])) {
        st.put(v, k);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
}

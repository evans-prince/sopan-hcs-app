// Tiny IndexedDB wrapper. Everything stays on this device.
// Store "kv" holds the app state (one JSON value). Store "files" holds uploaded PDFs, images and note files as Blobs.
const DB_NAME = 'sopan-hcs';
let dbp;
function open() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      if (!db.objectStoreNames.contains('files')) db.createObjectStore('files');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function tx(store, mode, fn) {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    let out;
    Promise.resolve(fn(s)).then(v => { out = v; });
    t.oncomplete = () => res(out && typeof out === 'object' && 'readyState' in out && 'result' in out ? out.result : out);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  });
}
export const kvGet = key => tx('kv', 'readonly', s => s.get(key));
export const kvSet = (key, val) => tx('kv', 'readwrite', s => { s.put(val, key); });
export const fileGet = id => tx('files', 'readonly', s => s.get(id));
export const filePut = (id, blob) => tx('files', 'readwrite', s => { s.put(blob, id); });
export const fileDel = id => tx('files', 'readwrite', s => { s.delete(id); });
export const fileKeys = () => tx('files', 'readonly', s => s.getAllKeys());

export async function storageInfo() {
  const out = { persisted: false, usage: 0, quota: 0 };
  try {
    if (navigator.storage?.persisted) out.persisted = await navigator.storage.persisted();
    if (navigator.storage?.estimate) Object.assign(out, await navigator.storage.estimate());
  } catch {}
  return out;
}
export async function askPersist() {
  try { return navigator.storage?.persist ? await navigator.storage.persist() : false; } catch { return false; }
}

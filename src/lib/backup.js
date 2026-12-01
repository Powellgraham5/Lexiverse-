// Back up and restore everything a learner has made: progress, saved words, lists, notes,
// scores and settings. One small JSON file the learner keeps; nothing is sent anywhere.
import { openDB, STORES } from './db.js';

export const BACKUP_APP = 'lexiverse';
export const BACKUP_VERSION = 1;
// The dictionary and translation cache is left out: it refills itself online.
const SKIP_STORES = ['cache'];
// Per-device flags: a downloaded voice or a down recording host belongs to this phone only.
const skipLocal = (k) => k.startsWith('lx-voice-') || k === 'lx-audio-down';

const promisify = (req) => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });

function readStore(db, name) {
  return new Promise((resolve, reject) => {
    const rows = [];
    const req = db.transaction(name, 'readonly').objectStore(name).openCursor();
    req.onsuccess = () => {
      const cur = req.result;
      if (!cur) return resolve(rows);
      rows.push(STORES[name] ? cur.value : [cur.key, cur.value]);
      cur.continue();
    };
    req.onerror = () => reject(req.error);
  });
}

export async function makeBackup({ storage = globalThis.localStorage, now = Date.now() } = {}) {
  const db = await openDB();
  const data = {};
  for (const name of Object.keys(STORES)) {
    if (!SKIP_STORES.includes(name)) data[name] = await readStore(db, name);
  }
  const local = {};
  for (let i = 0; i < (storage?.length || 0); i++) {
    const k = storage.key(i);
    if (k && !skipLocal(k)) local[k] = storage.getItem(k);
  }
  return { app: BACKUP_APP, version: BACKUP_VERSION, createdAt: new Date(now).toISOString(), local, db: data };
}

// Throws a learner-friendly message when the file is not a Lexiverse backup.
export function checkBackup(obj) {
  if (!obj || obj.app !== BACKUP_APP || typeof obj.db !== 'object' || typeof obj.local !== 'object') {
    throw new Error("This file isn't a Lexiverse backup.");
  }
  if (obj.version > BACKUP_VERSION) throw new Error('This backup was made by a newer Lexiverse. Update the app, then try again.');
  for (const [name, rows] of Object.entries(obj.db)) {
    if (!(name in STORES) || SKIP_STORES.includes(name) || !Array.isArray(rows)) throw new Error("This backup file is damaged.");
  }
  return obj;
}

// Replaces this device's progress with the backup's.
export async function restoreBackup(obj, { storage = globalThis.localStorage } = {}) {
  checkBackup(obj);
  const db = await openDB();
  const names = Object.keys(obj.db);
  const tx = db.transaction(names, 'readwrite');
  for (const name of names) {
    const store = tx.objectStore(name);
    store.clear();
    for (const row of obj.db[name]) {
      if (STORES[name]) store.put(row);
      else store.put(row[1], row[0]);
    }
  }
  await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error); });
  if (storage) {
    const keep = [];
    for (let i = 0; i < storage.length; i++) { const k = storage.key(i); if (k && skipLocal(k)) keep.push([k, storage.getItem(k)]); }
    storage.clear();
    for (const [k, v] of keep) storage.setItem(k, v);
    for (const [k, v] of Object.entries(obj.local)) if (!skipLocal(k)) storage.setItem(k, String(v));
  }
  return { words: obj.db.words?.length || 0, lists: obj.db.lists?.length || 0 };
}

export const backupFileName = (now = new Date()) => `lexiverse-backup-${now.toISOString().slice(0, 10)}.json`;

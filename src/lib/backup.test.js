import 'fake-indexeddb/auto';
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { put, get, all, clear, resetDB } from './db.js';
import { makeBackup, restoreBackup, checkBackup, backupFileName } from './backup.js';

class Mem {
  constructor(o = {}) { this.m = new Map(Object.entries(o)); }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  clear() { this.m.clear(); }
}

beforeEach(async () => { resetDB(); for (const s of ['words', 'lists', 'kv', 'reviews', 'history', 'cache']) await clear(s); });

test('a backup holds saved words, lists, progress and settings, but not the cache or device flags', async () => {
  await put('words', { id: 'serendipity', listIds: ['l1'] });
  await put('lists', { id: 'l1', name: 'Exam words' });
  await put('kv', { done: { a: 1 } }, 'path:waec');
  await put('cache', { id: 'dict:x', data: 1 });
  const ls = new Mem({ 'lx-profile': '{"goal":"x"}', 'lx-voice-yo': '1' });
  const b = await makeBackup({ storage: ls, now: 0 });
  assert.equal(b.app, 'lexiverse');
  assert.deepEqual(b.db.words, [{ id: 'serendipity', listIds: ['l1'] }]);
  assert.deepEqual(b.db.kv, [['path:waec', { done: { a: 1 } }]]);
  assert.equal(b.db.cache, undefined);
  assert.deepEqual(b.local, { 'lx-profile': '{"goal":"x"}' });
  assert.ok(JSON.stringify(b).length < 100000);
});

test('restoring brings everything back on another device, replacing what was there', async () => {
  await put('words', { id: 'benevolent' });
  await put('kv', { done: { b: 1 } }, 'path:essays');
  const backup = await makeBackup({ storage: new Mem({ 'lx-profile': '{"goal":"k"}', 'lx-settings': '{"textSize":125}' }) });
  // A different phone with other data.
  for (const s of ['words', 'kv']) await clear(s);
  await put('words', { id: 'other' });
  const phone = new Mem({ 'lx-profile': '{"goal":"e"}', 'lx-voice-ha': '1' });
  const r = await restoreBackup(JSON.parse(JSON.stringify(backup)), { storage: phone });
  assert.equal(r.words, 1);
  assert.deepEqual((await all('words')).map((w) => w.id), ['benevolent']);
  assert.deepEqual(await get('kv', 'path:essays'), { done: { b: 1 } });
  assert.equal(phone.getItem('lx-profile'), '{"goal":"k"}');
  assert.equal(phone.getItem('lx-settings'), '{"textSize":125}');
  assert.equal(phone.getItem('lx-voice-ha'), '1', 'this phone keeps its downloaded voice');
});

test('files that are not Lexiverse backups are refused with a clear message', () => {
  assert.throws(() => checkBackup({ hello: 1 }), /isn't a Lexiverse backup/);
  assert.throws(() => checkBackup({ app: 'lexiverse', version: 99, db: {}, local: {} }), /newer Lexiverse/);
  assert.throws(() => checkBackup({ app: 'lexiverse', version: 1, db: { nope: [] }, local: {} }), /damaged/);
  assert.equal(backupFileName(new Date('2026-12-01T10:00:00Z')), 'lexiverse-backup-2026-12-01.json');
});

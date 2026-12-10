import { get, put } from './db.js';

// Revision sets: the JAMB questions a learner got wrong (or left blank) in a mock exam. A question
// leaves its set once it is answered right twice in a row; a wrong answer starts it over.
// Stored as { items: { [questionId]: { subject, added, misses, right } } }.
const KEY = 'revise:jamb';
export const CLEAR_AFTER = 2;
export const MAX_ITEMS = 400;
export const SET_SIZE = 20;

export async function loadRevision() {
  const r = await get('kv', KEY).catch(() => null);
  return r && typeof r.items === 'object' ? r : { items: {} };
}

// mistakes: [{ id, subject }]. Returns the new store.
export function addMistakes(store, mistakes, now = Date.now()) {
  const items = { ...store.items };
  for (const m of mistakes) {
    if (!m?.id || !m.subject) continue;
    const old = items[m.id];
    items[m.id] = { subject: m.subject, added: old?.added || now, misses: (old?.misses || 0) + 1, right: 0 };
  }
  // A very long list helps no one: keep the most missed, then the newest.
  const ids = Object.keys(items);
  if (ids.length > MAX_ITEMS) {
    const keep = ids.sort((a, b) => items[b].misses - items[a].misses || items[b].added - items[a].added).slice(0, MAX_ITEMS);
    return { items: Object.fromEntries(keep.map((id) => [id, items[id]])) };
  }
  return { items };
}

// results: [{ id, ok }] from a revision session. Returns { store, cleared } where cleared counts
// the questions that left the set.
export function applyRevision(store, results) {
  const items = { ...store.items };
  let cleared = 0;
  for (const r of results) {
    const it = items[r.id];
    if (!it) continue;
    if (!r.ok) { items[r.id] = { ...it, misses: it.misses + 1, right: 0 }; continue; }
    if (it.right + 1 >= CLEAR_AFTER) { delete items[r.id]; cleared++; }
    else items[r.id] = { ...it, right: it.right + 1 };
  }
  return { store: { items }, cleared };
}

export async function saveMistakes(mistakes, now = Date.now()) {
  const next = addMistakes(await loadRevision(), mistakes, now);
  await put('kv', next, KEY);
  return next;
}
export async function recordRevision(results) {
  const { store, cleared } = applyRevision(await loadRevision(), results);
  await put('kv', store, KEY);
  return { store, cleared };
}

// { subjectId: count }, and the overall count.
export function revisionCounts(store) {
  const by = {};
  for (const it of Object.values(store?.items || {})) by[it.subject] = (by[it.subject] || 0) + 1;
  return { by, total: Object.values(by).reduce((n, c) => n + c, 0) };
}

// The question ids to revise next, for one subject or for all ('mix'): most missed first, then
// the longest waiting, then those nearest to leaving the set.
export function revisionIds(store, subject = 'mix', n = SET_SIZE) {
  return Object.entries(store?.items || {})
    .filter(([, it]) => subject === 'mix' || it.subject === subject)
    .sort(([, a], [, b]) => b.misses - a.misses || a.added - b.added || b.right - a.right)
    .slice(0, n)
    .map(([id]) => id);
}

// Which questions to add after a mock: every question not answered right, with its subject.
export function mockMistakes(sections, byId, answers) {
  return sections.flatMap((s) => s.ids.filter((id) => byId[id] && answers[id] !== byId[id].answer).map((id) => ({ id, subject: s.id })));
}

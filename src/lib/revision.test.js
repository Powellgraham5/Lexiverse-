import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addMistakes, applyRevision, revisionCounts, revisionIds, mockMistakes, MAX_ITEMS, CLEAR_AFTER } from './revision.js';

const empty = () => ({ items: {} });

test('mock mistakes are wrong or blank answers, each with its subject', () => {
  const byId = { e1: { answer: 0 }, e2: { answer: 1 }, m1: { answer: 2 }, m2: { answer: 3 } };
  const sections = [{ id: 'english', ids: ['e1', 'e2'] }, { id: 'mathematics', ids: ['m1', 'm2', 'gone'] }];
  const got = mockMistakes(sections, byId, { e1: 0, e2: 0, m1: 2 });
  assert.deepEqual(got, [{ id: 'e2', subject: 'english' }, { id: 'm2', subject: 'mathematics' }]);
});

test('adding mistakes counts repeats and restarts progress', () => {
  let s = addMistakes(empty(), [{ id: 'a', subject: 'english' }, { id: 'b', subject: 'biology' }], 10);
  s = applyRevision(s, [{ id: 'a', ok: true }]).store;
  assert.equal(s.items.a.right, 1);
  s = addMistakes(s, [{ id: 'a', subject: 'english' }, { bad: true }], 20);
  assert.deepEqual(s.items.a, { subject: 'english', added: 10, misses: 2, right: 0 });
  assert.deepEqual(revisionCounts(s), { by: { english: 1, biology: 1 }, total: 2 });
});

test(`a question leaves after ${CLEAR_AFTER} right answers in a row; a wrong one starts it over`, () => {
  let s = addMistakes(empty(), [{ id: 'a', subject: 'english' }], 1);
  s = applyRevision(s, [{ id: 'a', ok: true }]).store;
  s = applyRevision(s, [{ id: 'a', ok: false }]).store;
  assert.deepEqual(s.items.a, { subject: 'english', added: 1, misses: 2, right: 0 });
  s = applyRevision(s, [{ id: 'a', ok: true }]).store;
  const end = applyRevision(s, [{ id: 'a', ok: true }, { id: 'unknown', ok: true }]);
  assert.equal(end.cleared, 1);
  assert.deepEqual(end.store.items, {});
});

test('sets: one subject or all, most missed first, then the longest waiting', () => {
  let s = addMistakes(empty(), [{ id: 'a', subject: 'english' }, { id: 'b', subject: 'biology' }], 1);
  s = addMistakes(s, [{ id: 'c', subject: 'english' }], 2);
  s = addMistakes(s, [{ id: 'c', subject: 'english' }], 3);
  assert.deepEqual(revisionIds(s, 'english'), ['c', 'a']);
  assert.deepEqual(revisionIds(s), ['c', 'a', 'b']);
  assert.deepEqual(revisionIds(s, 'mix', 1), ['c']);
  assert.deepEqual(revisionIds(s, 'physics'), []);
});

test(`the store keeps at most ${MAX_ITEMS} questions, dropping the least missed and oldest`, () => {
  const many = Array.from({ length: MAX_ITEMS + 5 }, (_, i) => ({ id: `q${i}`, subject: 'english' }));
  let s = addMistakes(empty(), many.slice(0, 1), 0);
  s = addMistakes(s, many, 5);
  assert.equal(Object.keys(s.items).length, MAX_ITEMS);
  assert.ok(s.items.q0, 'the most missed stays');
});

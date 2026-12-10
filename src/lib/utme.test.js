import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UTME, utmeStatus, daysBetween, validDate, loadExamDay, saveExamDay, niceDate, paceTip, examIcs } from './utme.js';

const memory = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};

test('counts whole days to the start of the UTME, with the milestones still ahead', () => {
  const s = utmeStatus({ today: '2026-12-10' });
  assert.equal(s.phase, 'before');
  assert.equal(s.target, UTME.start);
  assert.equal(s.days, 95);
  assert.equal(s.weeks, 13);
  assert.deepEqual(s.upcoming.map((m) => m.id), ['reg', 'mock']);
  assert.deepEqual(utmeStatus({ today: '2027-01-20' }).upcoming.map((m) => m.id), ['mock']);
});

test('the learner’s own exam day replaces the start date, and a past one is ignored', () => {
  const s = utmeStatus({ today: '2027-03-10', own: '2027-03-19' });
  assert.equal(s.own, true);
  assert.equal(s.days, 9);
  const old = utmeStatus({ today: '2027-03-20', own: '2027-03-19' });
  assert.equal(old.own, false);
  assert.equal(old.phase, 'during');
});

test('exam day, the open window and after the UTME', () => {
  assert.equal(utmeStatus({ today: '2027-03-15' }).phase, 'today');
  assert.equal(utmeStatus({ today: '2027-03-18' }).phase, 'during');
  assert.equal(utmeStatus({ today: '2027-03-27' }).phase, 'during');
  assert.equal(utmeStatus({ today: '2027-03-28' }).phase, 'over');
});

test('dates: real days only, and days across a month and a leap year', () => {
  assert.equal(validDate('2027-02-28'), true);
  assert.equal(validDate('2027-02-29'), false);
  assert.equal(validDate('2028-02-29'), true);
  assert.equal(validDate('15/03/2027'), false);
  assert.equal(daysBetween('2027-02-28', '2027-03-01'), 1);
  assert.equal(niceDate('2027-03-15'), 'Monday 15 March 2027');
  assert.equal(niceDate('2027-02-20', { short: true }), '20 February');
  for (const m of UTME.milestones) assert.ok(validDate(m.date), m.id);
});

test('the exam day is saved, cleared, and survives bad storage', () => {
  const s = memory();
  assert.equal(loadExamDay(s), null);
  saveExamDay('2027-03-19', s);
  assert.equal(loadExamDay(s), '2027-03-19');
  saveExamDay('', s);
  assert.equal(loadExamDay(s), null);
  s.setItem('lx-utme', '{bad');
  assert.equal(loadExamDay(s), null);
  assert.equal(loadExamDay(null), null);
});

test('pace tips and the calendar file, with no em dashes', () => {
  assert.match(paceTip(95), /13 practice papers/);
  assert.match(paceTip(5), /last mock/);
  assert.match(paceTip(1), /exam slip/);
  const ics = examIcs('2027-03-31', 'https://example.org/', new Date(Date.UTC(2026, 11, 10)));
  assert.match(ics, /DTSTART;VALUE=DATE:20270331/);
  assert.match(ics, /DTEND;VALUE=DATE:20270401/);
  for (const t of [ics, paceTip(95), paceTip(5), paceTip(1)]) assert.ok(!t.includes('—'));
});

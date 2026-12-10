import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BADGES, longestStreak, checkBadges, loadBadges, badgeBoard, nextBadge, badgeText } from './badges.js';
import { recordActivity } from './streak.js';

const memory = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
const run = (from, n) => Array.from({ length: n }, (_, i) => { const d = new Date(Date.UTC(...from.split('-').map((x, k) => (k === 1 ? x - 1 : +x)) ) + i * 86400000); return d.toISOString().slice(0, 10); });

test('longest streak counts the longest run, across months, ignoring repeats and junk', () => {
  assert.equal(longestStreak([]), 0);
  assert.equal(longestStreak(['2026-12-01', '2026-12-03']), 1);
  assert.equal(longestStreak([...run('2026-11-28', 5), '2026-12-02', 'bad', '2026-12-10']), 5);
});

test('the first check is silent; later checks announce each new badge once', () => {
  const s = memory();
  assert.deepEqual(checkBadges(run('2026-12-01', 8), s, '2026-12-08'), [], 'silent backfill');
  assert.deepEqual(loadBadges(s), { s3: '2026-12-08', s7: '2026-12-08' });
  assert.deepEqual(checkBadges(run('2026-12-01', 13), s, '2026-12-13'), []);
  assert.deepEqual(checkBadges(run('2026-12-01', 14), s, '2026-12-14').map((b) => b.id), ['s14']);
  assert.deepEqual(checkBadges(run('2026-12-01', 14), s, '2026-12-15'), [], 'only once');
});

test('a new learner hears about the 3-day badge on day three', () => {
  const s = memory();
  recordActivity('review', s, '2026-12-01');
  recordActivity('review', s, '2026-12-02');
  assert.deepEqual(loadBadges(s), {});
  recordActivity('review', s, '2026-12-03');
  assert.deepEqual(loadBadges(s), { s3: '2026-12-03' });
});

test('earned badges stay after the streak breaks, and the board shows days left', () => {
  const board = badgeBoard(['2026-12-20'], { s3: '2026-12-03', s7: '2026-12-07' }, 1);
  assert.deepEqual(board.filter((b) => b.earned).map((b) => b.id), ['s3', 's7']);
  assert.equal(board.find((b) => b.id === 's14').left, 13);
  assert.equal(nextBadge(board).id, 's14');
  assert.equal(nextBadge(BADGES.map((b) => ({ ...b, earned: true }))), null);
  const t = badgeText(BADGES[1], 'https://example.org');
  assert.match(t, /7-day learning streak.*One week strong/);
  assert.ok(!t.includes('—'));
});

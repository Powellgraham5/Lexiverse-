import { local } from './store.js';
// Streaks: a day counts when the learner finishes the daily challenge or a review.
// Days are local calendar dates (YYYY-MM-DD) so the streak follows the learner's clock.
import { dayKey } from './daily.js';
import { checkBadges } from './badges.js';

const KEY = 'lx-activity';

const prevDay = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
};

// Consecutive active days ending today, or ending yesterday if today isn't done yet.
export function currentStreak(days, today = dayKey()) {
  const set = new Set(days);
  let day = set.has(today) ? today : prevDay(today);
  let n = 0;
  while (set.has(day)) { n++; day = prevDay(day); }
  return n;
}

export function loadActivity(storage = local()) {
  try { return JSON.parse(storage?.getItem(KEY) || '{}'); } catch { return {}; }
}

// activity = { days: ['2026-10-26', ...], challenge: { day: true }, minutes: { day: n }, quizzes: { day: n } }
export function recordActivity(kind, storage = local(), today = dayKey(), minutes = 0) {
  const a = loadActivity(storage);
  a.days = [...new Set([...(a.days || []), today])].slice(-400);
  if (kind === 'challenge') a.challenge = { ...(a.challenge || {}), [today]: true };
  if (kind === 'quiz') a.quizzes = { ...(a.quizzes || {}), [today]: (a.quizzes?.[today] || 0) + 1 };
  if (minutes > 0) a.minutes = { ...(a.minutes || {}), [today]: Math.round(((a.minutes?.[today] || 0) + minutes) * 10) / 10 };
  try { storage?.setItem(KEY, JSON.stringify(a)); } catch { /* storage full or blocked */ }
  // A streak badge just earned is announced by the app shell (src/app/Shell.jsx).
  const fresh = checkBadges(a.days, storage, today);
  if (fresh.length && typeof globalThis.dispatchEvent === 'function') globalThis.dispatchEvent(new CustomEvent('lx-badge', { detail: fresh }));
  return a;
}

export const challengeDone = (a, today = dayKey()) => Boolean(a.challenge?.[today]);

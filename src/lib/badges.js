import { local } from './store.js';
import { dayKey } from './daily.js';

// Streak badges: earned once a learner's streak reaches each length, and kept for good, even if
// the streak later breaks. Stored as { [badgeId]: 'YYYY-MM-DD' } (the day it was earned).
export const BADGES = Object.freeze([
  { id: 's3', days: 3, name: 'Warming up', colour: '#FFC530' },
  { id: 's7', days: 7, name: 'One week strong', colour: '#C8F560' },
  { id: 's14', days: 14, name: 'Two week habit', colour: '#39C6FF' },
  { id: 's30', days: 30, name: 'One month', colour: '#FF8AD0' },
  { id: 's60', days: 60, name: 'Unstoppable', colour: '#FF5C39' },
  { id: 's100', days: 100, name: 'Hundred days', colour: '#1F5BFF' }
]);
const KEY = 'lx-badges';

const num = (key) => Math.round(Date.UTC(...key.split('-').map((n, i) => (i === 1 ? n - 1 : +n))) / 86400000);

// The longest run of consecutive days in a list of day keys.
export function longestStreak(days = []) {
  const ns = [...new Set(days.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).map(num))].sort((a, b) => a - b);
  let best = 0, run = 0;
  ns.forEach((n, i) => { run = i && n === ns[i - 1] + 1 ? run + 1 : 1; best = Math.max(best, run); });
  return best;
}

export function loadBadges(storage = local()) {
  try {
    const v = JSON.parse(storage?.getItem(KEY) || 'null');
    return v && typeof v === 'object' ? v : null;
  } catch { return null; }
}

// Records any badges the learner's days now earn and returns the newly earned ones. The very first
// check (nothing stored yet) is silent, so someone with a long streak isn't flooded with news.
export function checkBadges(days, storage = local(), today = dayKey()) {
  const stored = loadBadges(storage);
  const best = longestStreak(days);
  const have = stored || {};
  const fresh = BADGES.filter((b) => best >= b.days && !have[b.id]);
  if (!fresh.length && stored) return [];
  const next = { ...have, ...Object.fromEntries(fresh.map((b) => [b.id, today])) };
  try { storage?.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked: badges show from the streak itself */ }
  return stored ? fresh : [];
}

// Every badge with whether it is earned, when, and how many more days it needs.
export function badgeBoard(days, stored = {}, streak = 0) {
  const best = longestStreak(days);
  return BADGES.map((b) => {
    const at = stored?.[b.id] || null;
    const earned = Boolean(at) || best >= b.days;
    return { ...b, earned, at, left: earned ? 0 : Math.max(1, b.days - streak) };
  });
}

// The next badge to aim for, or null when all are earned.
export const nextBadge = (board) => board.find((b) => !b.earned) || null;

export function badgeText(badge, url) {
  return `I kept a ${badge.days}-day learning streak on Lexiverse and earned the "${badge.name}" badge. Learn with me, free: ${url}`;
}

import { local } from './store.js';
import { dayKey } from './daily.js';

// The UTME countdown. JAMB's announced dates for the 2027 UTME (announced 30 November 2026), plus
// the learner's own exam day once their exam slip gives it. Update DATES each year when JAMB
// announces the next timetable; until then the card says the next dates are not out yet.
export const UTME = Object.freeze({
  year: 2027,
  start: '2027-03-15',   // the UTME window opens
  end: '2027-03-27',     // reports give 25 or 27 March: the later day keeps the card up for everyone
  checked: '2026-12-10',
  milestones: Object.freeze([
    { id: 'reg', label: 'Registration closes', date: '2027-01-15' },
    { id: 'mock', label: 'Optional JAMB mock exam', date: '2027-02-20' },
    { id: 'utme', label: 'UTME begins', date: '2027-03-15' }
  ])
});
export const UTME_NOTE = 'Dates from JAMB’s 2027 timetable. Check jamb.gov.ng and your exam slip for your own day.';

const KEY = 'lx-utme';
const VALID = /^\d{4}-\d{2}-\d{2}$/;
const dayNumber = (key) => Math.round(Date.UTC(...key.split('-').map((n, i) => (i === 1 ? n - 1 : +n))) / 86400000);
export const daysBetween = (from, to) => dayNumber(to) - dayNumber(from);

// A real calendar day, not a typo like 2027-02-31.
export function validDate(key) {
  if (typeof key !== 'string' || !VALID.test(key)) return false;
  const [y, m, d] = key.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

export function loadExamDay(storage = local()) {
  try {
    const v = JSON.parse(storage?.getItem(KEY) || 'null')?.date;
    return validDate(v) ? v : null;
  } catch { return null; }
}
export function saveExamDay(date, storage = local()) {
  try {
    if (date && validDate(date)) storage?.setItem(KEY, JSON.stringify({ date }));
    else storage?.removeItem(KEY);
  } catch { /* storage blocked: the countdown uses JAMB's start date */ }
}

// Where the learner stands. phase is 'before' (counting down), 'today' (exam day), 'during'
// (the window is open but their own day is unknown) or 'over' (no dates for the next UTME yet).
export function utmeStatus({ today = dayKey(), own = null, cal = UTME } = {}) {
  const ownOk = own && validDate(own) && daysBetween(today, own) >= 0;
  const target = ownOk ? own : cal.start;
  const days = daysBetween(today, target);
  const upcoming = cal.milestones.filter((m) => daysBetween(today, m.date) > 0 && daysBetween(m.date, target) > 0);
  if (days > 0) return { phase: 'before', target, days, own: Boolean(ownOk), weeks: Math.floor(days / 7), upcoming };
  if (days === 0) return { phase: 'today', target, days: 0, own: Boolean(ownOk), upcoming: [] };
  if (daysBetween(today, cal.end) >= 0) return { phase: 'during', target: cal.start, days: 0, own: false, upcoming: [] };
  return { phase: 'over', target: null, days: null, own: false, upcoming: [] };
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
// "Monday 15 March 2027", or "15 March" with short.
export function niceDate(key, { short = false } = {}) {
  const [y, m, d] = key.split('-').map(Number);
  const wd = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return short ? `${d} ${MONTHS[m - 1]}` : `${wd} ${d} ${MONTHS[m - 1]} ${y}`;
}

// A short line on how to use the time left: one full mock a week until the exam.
export function paceTip(days) {
  if (days > 14) {
    const mocks = Math.floor(days / 7);
    return `One full mock exam a week gives you ${mocks} practice papers before the day.`;
  }
  if (days > 1) return 'Keep it light: a short set each day and one last mock exam.';
  if (days === 1) return 'Rest well tonight. Check your exam slip, centre and time.';
  return '';
}

// An all-day calendar event for the exam day, with a reminder the day before at 6 pm.
export function examIcs(date, url, now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}00Z`;
  const start = date.replaceAll('-', '');
  const [y, m, d] = date.split('-').map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  const end = `${next.getUTCFullYear()}${pad(next.getUTCMonth() + 1)}${pad(next.getUTCDate())}`;
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lexiverse//UTME countdown//EN', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:lexiverse-utme-${start}@lexiverse`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${start}`,
    `DTEND;VALUE=DATE:${end}`,
    'SUMMARY:My JAMB UTME',
    `DESCRIPTION:Good luck. Bring your exam slip. Practise on Lexiverse: ${url}`,
    `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Your UTME is tomorrow', 'TRIGGER:-PT6H', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', ''
  ].join('\r\n');
}

export function downloadExamIcs(date, url) {
  const blob = new Blob([examIcs(date, url)], { type: 'text/calendar' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'my-utme.ics';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

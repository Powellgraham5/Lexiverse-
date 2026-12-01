// JAMB question of the day: the same question for everyone on a given date, so a shared card
// and its link always match. Subjects take turns; only questions short enough for a card are used.
import { JAMB_SUBJECTS, loadBank } from './bank.js';
import { hash } from './hash.js';
import { optionOrder } from './paths.js';

export const KEYS = ['A', 'B', 'C', 'D'];
const dayNumber = (key) => Math.round(Date.UTC(...key.split('-').map((n, i) => (i === 1 ? n - 1 : +n))) / 86400000);
export const validDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) && !Number.isNaN(dayNumber(d));

// Questions that fit a phone-sized image: a short question and short options.
export const fitsCard = (q) => q.q.length <= 220 && q.options.every((o) => o.length <= 70);

export const subjectFor = (day) => JAMB_SUBJECTS[((dayNumber(day) % JAMB_SUBJECTS.length) + JAMB_SUBJECTS.length) % JAMB_SUBJECTS.length];

export function pickQuestion(questions, day) {
  const pool = questions.filter(fitsCard);
  const list = pool.length ? pool : questions;
  return list[hash(`qotd:${day}`) % list.length];
}

export async function questionOfTheDay(day) {
  const subject = subjectFor(day);
  const bank = await loadBank(subject.id);
  const q = pickQuestion(bank.questions, day);
  return { day, subject: subject.id, title: bank.title, q, order: optionOrder(q) };
}

export const qotdLink = (origin, day) => `${origin}/question?d=${day}`;

// The WhatsApp message: the question and options in the same order as the card and the app.
export function qotdText({ title, q, order }, url) {
  const opts = order.map((k, i) => `${KEYS[i]}. ${q.options[k]}`).join('\n');
  return `JAMB question of the day (${title})\n\n${q.q}\n\n${opts}\n\nAnswer it free on Lexiverse: ${url}`;
}

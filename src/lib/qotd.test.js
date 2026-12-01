import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickQuestion, subjectFor, fitsCard, qotdText, qotdLink, validDay, questionOfTheDay } from './qotd.js';
import { JAMB_SUBJECTS } from './bank.js';

test('everyone gets the same question on the same day, and a different one the next day', async () => {
  const a = await questionOfTheDay('2026-12-01');
  const b = await questionOfTheDay('2026-12-01');
  const c = await questionOfTheDay('2026-12-02');
  assert.equal(a.q.id, b.q.id);
  assert.notEqual(a.subject, c.subject, 'subjects take turns');
  assert.deepEqual([...a.order].sort(), [0, 1, 2, 3]);
});

test('all ten subjects come round in ten days, and every pick fits on a card', async () => {
  const days = Array.from({ length: 10 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`);
  assert.equal(new Set(days.map((d) => subjectFor(d).id)).size, JAMB_SUBJECTS.length);
  for (const d of days) assert.ok(fitsCard((await questionOfTheDay(d)).q), d);
});

test('the WhatsApp message lists the options in the card order, with the link', async () => {
  const x = await questionOfTheDay('2026-12-05');
  const url = qotdLink('https://lexiverse.example', x.day);
  assert.equal(url, 'https://lexiverse.example/question?d=2026-12-05');
  const t = qotdText(x, url);
  assert.match(t, /^JAMB question of the day \(/);
  assert.ok(t.includes(`A. ${x.q.options[x.order[0]]}`));
  assert.ok(t.endsWith(url));
  assert.ok(!t.includes('—'), 'no em dashes');
});

test('dates in links are checked', () => {
  assert.ok(validDay('2026-12-01'));
  assert.ok(!validDay('2026-1-1'));
  assert.ok(!validDay('<script>'));
  assert.equal(pickQuestion([{ q: 'x'.repeat(300), options: ['a', 'b', 'c', 'd'] }], '2026-12-01').q.length, 300, 'falls back when nothing fits');
});

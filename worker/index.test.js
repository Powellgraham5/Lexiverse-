import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { translate, cleanLog } from './index.js';

class KV { constructor() { this.m = new Map(); this.puts = 0; } async get(k) { return this.m.get(k) ?? null; } async put(k, v) { this.puts++; this.m.set(k, v); } }
const ctx = () => { const w = []; return { waitUntil: (p) => w.push(p), done: () => Promise.all(w) }; };
const upstream = (calls, body = { responseData: { translatedText: 'inú dídùn' }, responseStatus: 200 }, status = 200) =>
  async (u) => { calls.push(u); return new Response(JSON.stringify(body), { status }); };

test('a word is translated once, then served to everyone from KV', async () => {
  const env = { TR: new KV(), CONTACT_EMAIL: 'owner@example.com' };
  const calls = [];
  const c1 = ctx();
  const r1 = await translate(new URL('https://x/api/translate?q=Happy&langpair=en|yo'), env, c1, upstream(calls));
  assert.equal((await r1.json()).responseData.translatedText, 'inú dídùn');
  await c1.done();
  assert.match(calls[0], /de=owner%40example\.com/, 'the contact email stays on the server');
  const r2 = await translate(new URL('https://x/api/translate?q=happy&langpair=en|yo'), env, ctx(), upstream(calls));
  const b2 = await r2.json();
  assert.equal(b2.responseData.translatedText, 'inú dídùn');
  assert.equal(b2.cached, true);
  assert.equal(calls.length, 1, 'the second learner costs nothing');
});

test('the daily limit and bad input come back as clear statuses, and are not cached', async () => {
  const env = { TR: new KV() };
  const q = await translate(new URL('https://x/api/translate?q=hi&langpair=en|ha'), env, ctx(), upstream([], { responseData: { translatedText: 'MYMEMORY WARNING: YOU USED ALL' } }));
  assert.equal(q.status, 429);
  assert.equal(env.TR.puts, 0);
  assert.equal((await translate(new URL('https://x/api/translate?q=&langpair=en|ha'), env, ctx())).status, 400);
  assert.equal((await translate(new URL('https://x/api/translate?q=hi&langpair=../etc'), env, ctx())).status, 400);
});

test('it still works without KV (just no sharing)', async () => {
  const r = await translate(new URL('https://x/api/translate?q=hi&langpair=en|ig'), {}, ctx(), upstream([]));
  assert.equal(r.status, 200);
});

test('logs keep the screen and error, never query strings or extra fields', () => {
  assert.deepEqual(cleanLog('{"kind":"view","path":"/challenge?name=Ada","ip":"1.2.3.4","v":"1"}'), { kind: 'view', path: '/challenge', v: '1' });
  const e = cleanLog(JSON.stringify({ kind: 'error', path: '/word/x', msg: 'boom', where: 'a.js:1:2' }));
  assert.equal(e.msg, 'boom');
  assert.equal(cleanLog('not json'), null);
});

test('other paths go to the app; unknown /api paths are 404', async () => {
  const env = { ASSETS: { fetch: async () => new Response('app') } };
  assert.equal(await (await worker.fetch(new Request('https://x/courses'), env, ctx())).text(), 'app');
  assert.equal((await worker.fetch(new Request('https://x/api/nope'), env, ctx())).status, 404);
  const log = await worker.fetch(new Request('https://x/api/log', { method: 'POST', body: '{"kind":"view","path":"/"}' }), env, ctx());
  assert.equal(log.status, 204);
});

test('an upstream refusal says why (status and detail), so it can be fixed', async () => {
  const r = await translate(new URL('https://x/api/translate?q=hi&langpair=en|yo'), { TR: new KV() }, ctx(), async () => new Response('Forbidden', { status: 403 }));
  const b = await r.json();
  assert.equal(r.status, 503);
  assert.equal(b.upstream, 403);
  assert.equal(b.detail, 'Forbidden');
});

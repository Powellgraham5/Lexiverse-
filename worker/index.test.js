import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { cleanLog } from './index.js';

const ctx = () => { const w = []; return { waitUntil: (p) => w.push(p), done: () => Promise.all(w) }; };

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


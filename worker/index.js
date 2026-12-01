// Lexiverse's tiny server, on Cloudflare's free plan. It only handles /api/*; every other
// request goes straight to the static app. Two jobs:
//   /api/translate  translates through MyMemory and keeps each result in KV, so a word is
//                   translated once for everyone instead of once per learner.
//   /api/log        anonymous page views and error reports, written to Workers Logs.
const UPSTREAM = 'https://api.mymemory.translated.net/get';
const MONTH = 60 * 60 * 24 * 30;

const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', ...headers }
});

export async function translate(url, env, ctx, fetchImpl = fetch) {
  const q = (url.searchParams.get('q') || '').trim().slice(0, 500);
  const pair = url.searchParams.get('langpair') || '';
  if (!q || !/^[a-z]{2,3}\|[a-z]{2,3}$/.test(pair)) return json({ responseStatus: 400 }, 400);
  const key = `tr:${pair}:${q.toLowerCase().replace(/\s+/g, ' ')}`;
  const hit = env.TR ? await env.TR.get(key).catch(() => null) : null;
  if (hit) return json({ responseData: { translatedText: hit }, responseStatus: 200, cached: true }, 200, { 'cache-control': 'public, max-age=86400' });

  const contact = env.CONTACT_EMAIL ? `&de=${encodeURIComponent(env.CONTACT_EMAIL)}` : '';
  let res, body;
  try {
    res = await fetchImpl(`${UPSTREAM}?q=${encodeURIComponent(q)}&langpair=${pair}${contact}`, {
      headers: { 'user-agent': 'Lexiverse/1.0 (free English learning app; +https://lexiverse.ehigiatorpowell1.workers.dev)', accept: 'application/json' }
    });
    body = await res.clone().json().catch(() => null);
  } catch (e) {
    console.log(JSON.stringify({ kind: 'translate-error', reason: String(e?.message || e).slice(0, 200) }));
    return json({ responseStatus: 503, upstream: 0 }, 503);
  }
  const out = body?.responseData?.translatedText;
  if (res.status === 429 || body?.quotaFinished || /MYMEMORY WARNING/i.test(out || '')) return json({ responseStatus: 429, quotaFinished: true }, 429);
  if (!res.ok || !out || Number(body?.responseStatus) >= 400) {
    const detail = body ? String(body.responseDetails || '').slice(0, 200) : (await res.text().catch(() => '')).slice(0, 200);
    console.log(JSON.stringify({ kind: 'translate-error', upstream: res.status, detail }));
    return json({ responseStatus: 503, upstream: res.status, detail }, 503);
  }
  if (env.TR) ctx.waitUntil(env.TR.put(key, out, { expirationTtl: MONTH * 6 }).catch(() => {}));
  return json({ responseData: { translatedText: out }, responseStatus: 200 }, 200, { 'cache-control': 'public, max-age=86400' });
}

// Keeps only what helps fix the app: the screen (no query string), the error text and where it happened.
export function cleanLog(raw) {
  let d; try { d = JSON.parse(raw); } catch { return null; }
  if (!d || typeof d !== 'object') return null;
  const s = (v, n) => String(v ?? '').slice(0, n);
  const entry = { kind: d.kind === 'error' ? 'error' : 'view', path: s(d.path, 200).replace(/[?#].*$/, ''), v: s(d.v, 40) };
  if (entry.kind === 'error') { entry.msg = s(d.msg, 500); entry.where = s(d.where, 300); }
  return entry;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/translate' && request.method === 'GET') return translate(url, env, ctx);
    if (url.pathname === '/api/log' && request.method === 'POST') {
      const raw = await request.text();
      if (raw.length > 4000) return new Response(null, { status: 413 });
      const entry = cleanLog(raw);
      if (entry) console.log(JSON.stringify(entry));
      return new Response(null, { status: entry ? 204 : 400 });
    }
    if (url.pathname.startsWith('/api/')) return json({ error: 'not found' }, 404);
    return env.ASSETS.fetch(request);
  }
};

// Lexiverse's tiny server, on Cloudflare's free plan. It only handles /api/*; every other
// request goes straight to the static app.
//   /api/log   anonymous page views and error reports, written to Workers Logs.

const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', ...headers }
});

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

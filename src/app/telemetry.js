// Anonymous page views and error reports, sent to Lexiverse's own /api/log (Cloudflare Workers Logs).
// No cookies, no IDs, no names: only the screen's path (without any query string) and, for errors,
// the message and where it happened. Off in local previews and when the browser asks not to be tracked.
const off = () => typeof window === 'undefined'
  || !import.meta.env.PROD
  || /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname)
  || navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';

function send(data) {
  if (off()) return;
  try {
    const body = JSON.stringify(data);
    if (!navigator.sendBeacon?.('/api/log', new Blob([body], { type: 'application/json' }))) {
      fetch('/api/log', { method: 'POST', body, keepalive: true, headers: { 'content-type': 'application/json' } }).catch(() => {});
    }
  } catch { /* never let reporting break the app */ }
}

let last = '';
export function trackView(path = location.pathname) {
  if (path === last) return;
  last = path;
  send({ kind: 'view', path });
}

let sent = 0;
export function reportError(error, where = '') {
  if (sent >= 5) return; // a broken page should not send hundreds of reports
  sent++;
  send({ kind: 'error', path: location.pathname, msg: String(error?.message || error).slice(0, 500), where: where || String(error?.stack || '').split('\n')[1]?.trim().slice(0, 300) || '' });
}

export function startErrorReports() {
  if (off()) return;
  addEventListener('error', (e) => reportError(e.error || e.message, `${String(e.filename || '').split('/').pop()}:${e.lineno}:${e.colno}`));
  addEventListener('unhandledrejection', (e) => reportError(e.reason, 'promise'));
}

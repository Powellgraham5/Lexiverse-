// "Share a word": draws a card on a canvas and shares it as an image (or downloads it).

const W = 1080, H = 1350;

function wrap(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

// Draws the card and returns the canvas. theme: 'light' | 'dark'.
export async function drawCard(canvas, { word, ipa, pos, def, theme = 'light' }) {
  const dark = theme === 'dark';
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  await document.fonts?.ready;
  ctx.fillStyle = dark ? '#0A0F1E' : '#FFFCF5';
  ctx.fillRect(0, 0, W, H);
  if (dark) {
    for (let i = 0; i < 90; i++) {
      const x = (Math.sin(i * 127.1) * 43758.5453 % 1 + 1) % 1 * W;
      const y = (Math.sin(i * 311.7) * 43758.5453 % 1 + 1) % 1 * H;
      ctx.fillStyle = `rgba(255,255,255,${0.3 + (i % 5) / 10})`;
      ctx.beginPath(); ctx.arc(x, y, 1 + (i % 3), 0, Math.PI * 2); ctx.fill();
    }
  }
  // Orbit rings and planet
  ctx.strokeStyle = dark ? '#3A3670' : '#B9B4F5';
  ctx.lineWidth = 4; ctx.setLineDash([14, 12]);
  ctx.beginPath(); ctx.arc(W / 2, 400, 250, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = dark ? '#1F5BFF' : '#1F5BFF';
  ctx.beginPath(); ctx.arc(W / 2, 400, 175, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FF8A65';
  ctx.beginPath(); ctx.arc(W / 2 + 250 * Math.cos(-0.6), 400 + 250 * Math.sin(-0.6), 26, 0, Math.PI * 2); ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F2F0FF';
  ctx.font = '700 24px "Inter Variable", Inter, sans-serif';
  ctx.fillText('WORD I LEARNED', W / 2, 392);
  ctx.fillText('TODAY', W / 2, 426);
  const ink = dark ? '#F3F1FF' : '#14123A';
  const muted = dark ? '#B4B0DA' : '#3B3866';
  let size = 104;
  ctx.font = `700 ${size}px "Space Grotesk Variable", "Space Grotesk", sans-serif`;
  while (ctx.measureText(word).width > W - 160 && size > 48) { size -= 4; ctx.font = `700 ${size}px "Space Grotesk Variable", "Space Grotesk", sans-serif`; }
  ctx.fillStyle = ink;
  ctx.fillText(word, W / 2, 790);
  ctx.font = '500 40px "Inter Variable", Inter, sans-serif';
  ctx.fillStyle = muted;
  ctx.fillText([ipa, pos].filter(Boolean).join(' · '), W / 2, 860);
  ctx.font = '600 46px "Inter Variable", Inter, sans-serif';
  ctx.fillStyle = ink;
  wrap(ctx, def, W - 200).slice(0, 4).forEach((l, i) => ctx.fillText(l, W / 2, 960 + i * 62));
  ctx.font = '700 44px "Space Grotesk Variable", "Space Grotesk", sans-serif';
  ctx.fillStyle = ink;
  const mark = 'lexi', verse = 'verse';
  const mw = ctx.measureText(mark + verse).width;
  ctx.textAlign = 'left';
  ctx.fillText(mark, W / 2 - mw / 2, H - 90);
  ctx.fillStyle = dark ? '#8FB0FF' : '#1F5BFF';
  ctx.fillText(verse, W / 2 - mw / 2 + ctx.measureText(mark).width, H - 90);
  return canvas;
}

const toBlob = (canvas) => new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));

export async function shareImage(canvas, word) {
  const blob = await toBlob(canvas);
  const file = new File([blob], `lexiverse-${word}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: word, text: `Word I learned today: ${word}` }); return 'shared'; } catch (e) {
      if (e?.name === 'AbortError') return 'cancelled';
    }
  }
  downloadBlob(blob, file.name);
  return 'downloaded';
}

export async function saveImage(canvas, word) {
  downloadBlob(await toBlob(canvas), `lexiverse-${word}.png`);
}

function downloadBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export const wordLink = (word) => `${location.origin}/word/${encodeURIComponent(word)}`;

// "JAMB question of the day" card: the question and four options, no answer, so friends try it.
export async function drawQuestionCard(canvas, { title, q, order, day, url }) {
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  await document.fonts?.ready;
  const INK = '#0D0B1F';
  ctx.fillStyle = '#FFFCF5'; ctx.fillRect(0, 0, W, H);
  // Sticker blobs in the corners.
  ctx.fillStyle = '#C8F560'; ctx.beginPath(); ctx.arc(W - 40, 40, 170, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = '#FF8AD0'; ctx.beginPath(); ctx.arc(40, H - 60, 110, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const box = (x, y, w, h, r, fill, shadow = 8) => {
    ctx.fillStyle = INK; roundRect(ctx, x + shadow, y + shadow, w, h, r); ctx.fill();
    ctx.fillStyle = fill; roundRect(ctx, x, y, w, h, r); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  };
  // Header pill and subject.
  ctx.font = '800 34px "Space Grotesk Variable", "Space Grotesk", Inter, sans-serif';
  const label = 'JAMB QUESTION OF THE DAY';
  const lw = ctx.measureText(label).width + 56;
  box(72, 84, lw, 72, 36, '#FFC530', 6);
  ctx.fillStyle = INK; ctx.textBaseline = 'middle'; ctx.fillText(label, 100, 121);
  ctx.font = '700 40px "Inter Variable", Inter, sans-serif';
  ctx.fillText(`${title} · ${new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`, 72, 210);
  // The question, shrinking until it fits.
  let size = 60, lines;
  do { ctx.font = `700 ${size}px "Space Grotesk Variable", "Space Grotesk", Inter, sans-serif`; lines = wrap(ctx, q.q, W - 144); size -= 4; } while (lines.length * size * 1.25 > 330 && size > 34);
  ctx.textBaseline = 'top';
  const lineH = (size + 4) * 1.22;
  lines.forEach((l, i) => ctx.fillText(l, 72, 270 + i * lineH));
  // Four options, just under the question (and never lower than the space allows).
  const gap = 22, h = 118;
  const top = Math.min(640, Math.round(270 + lines.length * lineH + 60));
  order.forEach((k, i) => {
    const y = top + i * (h + gap);
    box(72, y, W - 152, h, 28, '#FFFFFF', 6);
    box(96, y + 24, 70, 70, 18, ['#39C6FF', '#FF8AD0', '#C8F560', '#FFC530'][i], 0);
    ctx.fillStyle = INK; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    ctx.font = '800 40px "Space Grotesk Variable", Inter, sans-serif'; ctx.fillText(['A', 'B', 'C', 'D'][i], 131, y + 59);
    ctx.textAlign = 'left';
    let fs = 38; let ol;
    do { ctx.font = `600 ${fs}px "Inter Variable", Inter, sans-serif`; ol = wrap(ctx, q.options[k], W - 300); fs -= 3; } while (ol.length > 2 && fs > 24);
    ol.slice(0, 2).forEach((l, j) => ctx.fillText(l, 196, y + 59 + (j - (ol.length > 1 ? 0.5 : 0)) * (fs + 6)));
  });
  // Footer.
  ctx.textBaseline = 'alphabetic'; ctx.fillStyle = INK;
  ctx.font = '800 44px "Space Grotesk Variable", Inter, sans-serif'; ctx.fillText('Answer it free on Lexiverse', 200, H - 96);
  ctx.font = '600 30px "Inter Variable", Inter, sans-serif'; ctx.fillText(url.replace(/^https?:\/\//, ''), 200, H - 50);
  return canvas;
}

// "Streak badge" card: a big sticker badge with the streak length, to post on a WhatsApp status.
export async function drawBadgeCard(canvas, { badge, url }) {
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  await document.fonts?.ready;
  const INK = '#0D0B1F';
  const light = badge.colour === '#1F5BFF' ? '#FFFFFF' : INK;
  ctx.fillStyle = '#FFFCF5'; ctx.fillRect(0, 0, W, H);
  ctx.lineWidth = 4; ctx.strokeStyle = INK;
  ctx.fillStyle = '#FF8AD0'; ctx.beginPath(); ctx.arc(W - 30, 60, 150, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#39C6FF'; ctx.beginPath(); ctx.arc(30, H - 80, 120, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Header pill.
  ctx.font = '800 34px "Space Grotesk Variable", "Space Grotesk", Inter, sans-serif';
  const label = 'STREAK BADGE';
  const lw = ctx.measureText(label).width + 56;
  ctx.fillStyle = INK; roundRect(ctx, 78, 90, lw, 72, 36); ctx.fill();
  ctx.fillStyle = '#FFC530'; roundRect(ctx, 72, 84, lw, 72, 36); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK; ctx.textBaseline = 'middle'; ctx.fillText(label, 100, 121);
  // The badge: a sticker circle with the number of days.
  const cx = W / 2, cy = 560, r = 270;
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx + 14, cy + 14, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = badge.colour; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 8; ctx.stroke();
  ctx.lineWidth = 4; ctx.setLineDash([18, 14]); ctx.strokeStyle = light; ctx.beginPath(); ctx.arc(cx, cy, r - 40, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.strokeStyle = INK;
  ctx.fillStyle = light; ctx.textAlign = 'center';
  ctx.font = '800 230px "Space Grotesk Variable", "Space Grotesk", Inter, sans-serif'; ctx.fillText(String(badge.days), cx, cy - 20);
  ctx.font = '800 56px "Space Grotesk Variable", Inter, sans-serif'; ctx.fillText(badge.days === 1 ? 'DAY' : 'DAYS', cx, cy + 130);
  // The badge name and what it means.
  ctx.fillStyle = INK;
  ctx.font = '800 84px "Space Grotesk Variable", "Space Grotesk", Inter, sans-serif'; ctx.fillText(badge.name, cx, 950);
  ctx.font = '600 44px "Inter Variable", Inter, sans-serif'; ctx.fillText(`A ${badge.days}-day learning streak`, cx, 1035);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.font = '800 44px "Space Grotesk Variable", Inter, sans-serif'; ctx.fillText('Learn with me, free, on Lexiverse', 200, H - 96);
  ctx.font = '600 30px "Inter Variable", Inter, sans-serif'; ctx.fillText(url.replace(/^https?:\/\//, ''), 200, H - 50);
  return canvas;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// Shares a canvas as an image with a message (WhatsApp shows both); downloads it where sharing isn't possible.
export async function shareCanvas(canvas, name, text) {
  const blob = await toBlob(canvas);
  const file = new File([blob], `${name}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text }); return 'shared'; } catch (e) { if (e?.name === 'AbortError') return 'cancelled'; }
  }
  downloadBlob(blob, file.name);
  return 'downloaded';
}

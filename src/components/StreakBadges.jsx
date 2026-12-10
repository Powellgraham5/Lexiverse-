import { useRef } from 'preact/hooks';
import { toast } from './toast.jsx';
import { ShareIcon } from '../app/icons.jsx';
import { badgeBoard, nextBadge, loadBadges, badgeText } from '../lib/badges.js';
import { drawBadgeCard, shareCanvas } from '../lib/share.js';
import './streak-badges.css';

const nice = (key) => new Date(`${key}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

// Streak badges on the Progress page: earned ones in colour with a Share button, the rest still to come.
export function StreakBadges({ days, streak }) {
  const board = badgeBoard(days, loadBadges() || {}, streak);
  const earned = board.filter((b) => b.earned);
  const next = nextBadge(board);
  const canvas = useRef(null);
  async function share(badge) {
    try {
      const url = location.origin + '/';
      await drawBadgeCard(canvas.current, { badge, url });
      const r = await shareCanvas(canvas.current, `lexiverse-${badge.days}-day-streak`, badgeText(badge, url));
      if (r === 'downloaded') toast({ text: 'Image saved. Post it to your WhatsApp status.', kind: 'success' });
    } catch { toast({ text: "Couldn't make the image on this device", kind: 'error' }); }
  }
  return (
    <section class="pg-card lx-card sb" id="badges" aria-labelledby="sb-h">
      <div class="pg-card-head"><h2 id="sb-h">Streak badges</h2><b class="pg-total">{earned.length} / {board.length}</b></div>
      <p class="sb-next">{next ? `Next: ${next.name}, ${next.left} more day${next.left === 1 ? '' : 's'} in a row.` : 'You have earned every streak badge. Amazing.'}</p>
      <ul class="sb-grid">
        {board.map((b) => (
          <li key={b.id} class={b.earned ? 'earned' : 'locked'}>
            <span class="sb-badge" style={b.earned ? { '--sb': b.colour, '--sb-ink': b.colour === '#1F5BFF' ? '#FFFFFF' : '#0D0B1F' } : undefined} aria-hidden="true"><b>{b.days}</b><span>days</span></span>
            <b class="sb-name">{b.name}</b>
            <span class="sb-when">{b.earned ? (b.at ? `Earned ${nice(b.at)}` : 'Earned') : `${b.days}-day streak`}</span>
            <span class="lx-sr">{b.earned ? '' : `. Locked, ${b.left} more day${b.left === 1 ? '' : 's'}`}</span>
            {b.earned && <button type="button" class="sb-share" onClick={() => share(b)} aria-label={`Share the ${b.name} badge`}><ShareIcon size={16} />Share</button>}
          </li>
        ))}
      </ul>
      <canvas ref={canvas} class="sb-canvas" aria-hidden="true" />
    </section>
  );
}

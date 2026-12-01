import { useEffect, useRef, useState } from 'preact/hooks';
import { useLocation } from 'preact-iso';
import { usePage } from '../../app/usePage.js';
import { goBack } from '../../app/Shell.jsx';
import { BackIcon, ShareIcon, CopyIcon, ChevronIcon, LearnIcon } from '../../app/icons.jsx';
import { toast } from '../../components/toast.jsx';
import { VIEWS } from '../Paths/exercises.jsx';
import { dayKey } from '../../lib/daily.js';
import { questionOfTheDay, qotdLink, qotdText, validDay } from '../../lib/qotd.js';
import { drawQuestionCard, shareCanvas } from '../../lib/share.js';
import { whatsappUrl } from '../../lib/challenge.js';
import { recordActivity } from '../../lib/streak.js';
import { BANK_NOTE } from '../../lib/bank.js';
import './qotd.css';

// JAMB question of the day: answer it, then share it to WhatsApp as an image so friends try it too.
export default function Qotd() {
  usePage('Question of the day');
  const { query } = useLocation();
  const today = dayKey();
  const day = validDay(query.d) ? query.d : today;
  const [x, setX] = useState(null);
  const [failed, setFailed] = useState(false);
  const [answered, setAnswered] = useState(null);
  const [done, setDone] = useState(false);
  const canvas = useRef(null);
  useEffect(() => { setX(null); setAnswered(null); setDone(false); questionOfTheDay(day).then(setX).catch(() => setFailed(true)); }, [day]);

  const url = x ? qotdLink(location.origin, day) : '';
  async function share() {
    try {
      await drawQuestionCard(canvas.current, { ...x, url });
      const r = await shareCanvas(canvas.current, `jamb-question-${day}`, qotdText(x, url));
      if (r === 'downloaded') toast({ text: 'Image saved. Post it to your WhatsApp status or a group.', kind: 'success' });
    } catch { toast({ text: "Couldn't make the image on this device", kind: 'error' }); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(qotdText(x, url)); toast({ text: 'Question and link copied', kind: 'success' }); } catch { toast({ text: "Couldn't copy", kind: 'error' }); }
  }

  if (failed) return <p class="lx-empty" role="alert">This question couldn't load. Check your connection and try again.</p>;
  if (!x) return <div aria-busy="true"><h1 class="lx-sr">Question of the day</h1><span class="lx-skeleton qd-sk" /></div>;
  const View = VIEWS.choice;
  const dateText = new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <div class="lx-top"><a class="lx-round" href="/" aria-label="Back" onClick={goBack}><BackIcon /></a></div>
      <p class="qd-eyebrow lx-rise"><span class="qd-pill">JAMB question of the day</span> {x.title} · {day === today ? 'Today' : dateText}</p>
      <div class="qd-q">
        <View key={`${day}-${x.q.id}`} x={{ ...x.q, type: 'choice' }}
          onAnswer={(ok) => { if (answered === null) { setAnswered(ok); try { recordActivity('review'); } catch { /* storage off */ } } }}
          onDone={() => setDone(true)} />
      </div>
      {(answered !== null || done) && (
        <section class="qd-after lx-card lx-rise" aria-labelledby="qd-after-h">
          <h2 id="qd-after-h">{answered ? 'You got it. Can your friends?' : 'Tough one. See if your friends know it.'}</h2>
          <p>Share the question as a picture. The answer stays hidden until they open it.</p>
        </section>
      )}
      <div class="qd-share lx-rise lx-d1">
        <button type="button" class="lx-btn" onClick={share}><ShareIcon size={20} />Share to WhatsApp</button>
        <a class="lx-btn secondary" href={whatsappUrl(qotdText(x, url))} target="_blank" rel="noopener">Send as text</a>
        <button type="button" class="lx-btn ghost" onClick={copy}><CopyIcon size={18} />Copy</button>
      </div>
      <a class="pd-test lx-rise lx-d2" href={`/learn/bank/jamb/${x.subject}`}><LearnIcon /><span><b>More {x.title} questions</b><span>A full practice set, every answer explained</span></span><ChevronIcon /></a>
      <p class="qd-note">A new question every day. {BANK_NOTE}</p>
      <canvas ref={canvas} class="qd-canvas" aria-hidden="true" />
    </>
  );
}

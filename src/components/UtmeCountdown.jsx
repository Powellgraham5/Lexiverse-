import { useState } from 'preact/hooks';
import { Sheet } from './Sheet.jsx';
import { toast } from './toast.jsx';
import { dayKey } from '../lib/daily.js';
import { UTME, UTME_NOTE, utmeStatus, loadExamDay, saveExamDay, niceDate, paceTip, daysBetween, validDate, downloadExamIcs } from '../lib/utme.js';
import './daily-plan.css';
import './utme-countdown.css';

const inDays = (n) => (n === 1 ? 'tomorrow' : `in ${n} days`);

// The UTME countdown on the JAMB home: days to go, what comes before it, and the learner's own exam day.
export function UtmeCountdown({ today = dayKey() }) {
  const [own, setOwn] = useState(loadExamDay);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const s = utmeStatus({ today, own });
  const openSheet = () => { setDraft(own || UTME.start); setOpen(true); };
  const save = () => {
    if (!validDate(draft) || daysBetween(today, draft) < 0) { toast({ text: 'Choose a day from today onwards', kind: 'error' }); return; }
    saveExamDay(draft); setOwn(draft); setOpen(false);
    toast({ text: `Counting down to ${niceDate(draft)}`, kind: 'success' });
  };
  const clear = () => {
    saveExamDay(null); setOwn(null); setOpen(false);
    toast({ text: 'Counting down to the start of the UTME', kind: 'success' });
  };
  const addToCalendar = () => {
    try {
      downloadExamIcs(s.target, location.origin + '/');
      toast({ text: 'Open the downloaded file to add your exam day to your calendar', kind: 'success' });
    } catch { toast({ text: "Couldn't create the calendar event", kind: 'error' }); }
  };

  return (
    <section class="uc" aria-labelledby="uc-h">
      <div class="uc-main">
        <h2 class="uc-eyebrow" id="uc-h">{s.own ? 'Your UTME' : `UTME ${UTME.year}`}</h2>
        {s.phase === 'before' && <>
          <p class="uc-days"><b>{s.days}</b><span>{s.days === 1 ? 'day to go' : 'days to go'}</span></p>
          <p class="uc-date">{s.own ? 'Your exam: ' : 'Starts '}{niceDate(s.target)}</p>
          <p class="uc-tip">{paceTip(s.days)}</p>
        </>}
        {s.phase === 'today' && <>
          <p class="uc-big">Today is the day</p>
          <p class="uc-date">Good luck. Bring your exam slip and arrive early.</p>
        </>}
        {s.phase === 'during' && <>
          <p class="uc-big">The UTME is on</p>
          <p class="uc-date">Check your exam slip for your day, and add it here.</p>
        </>}
        {s.phase === 'over' && <>
          <p class="uc-big">The {UTME.year} UTME is over</p>
          <p class="uc-date">The next dates are not out yet. Keep practising so you are ready.</p>
        </>}
        {s.phase !== 'over' && (
          <div class="uc-actions">
            <button type="button" class="uc-btn" onClick={openSheet}>{own ? 'Change my exam day' : 'Set my exam day'}</button>
            {(s.phase === 'before' || s.phase === 'today') && <button type="button" class="uc-btn ghost" onClick={addToCalendar}>Add to calendar</button>}
          </div>
        )}
      </div>
      {s.upcoming.length > 0 && (
        <ol class="uc-steps" aria-label="Coming up">
          {s.upcoming.map((m) => (
            <li key={m.id}><b>{niceDate(m.date, { short: true })}</b><span>{m.label}, {inDays(daysBetween(today, m.date))}</span></li>
          ))}
        </ol>
      )}
      <p class="uc-note">{UTME_NOTE}</p>
      <Sheet open={open} title="Your exam day" onClose={() => setOpen(false)}>
        <p class="dp-sheet-text">Your exam slip shows your own day. Add it here and the countdown uses it. JAMB holds the {UTME.year} UTME from {niceDate(UTME.start, { short: true })} to {niceDate(UTME.end, { short: true })}.</p>
        <label class="dp-time"><span>Exam day</span><input type="date" value={draft} min={today} onInput={(e) => setDraft(e.currentTarget.value)} /></label>
        <button type="button" class="lx-btn" onClick={save}>Save my exam day</button>
        {own && <button type="button" class="lx-btn secondary uc-reset" onClick={clear}>Use JAMB’s start date</button>}
      </Sheet>
    </section>
  );
}

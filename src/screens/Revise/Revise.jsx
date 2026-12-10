import { useEffect, useState } from 'preact/hooks';
import { goBack } from '../../app/Shell.jsx';
import { usePage } from '../../app/usePage.js';
import { BackIcon, ChevronIcon, LearnIcon, SlowIcon } from '../../app/icons.jsx';
import { JAMB_SUBJECTS, BANK_NOTE } from '../../lib/bank.js';
import { loadRevision, revisionCounts, CLEAR_AFTER } from '../../lib/revision.js';
import '../Paths/paths.css';
import '../Bank/bank.css';

const title = (id) => JAMB_SUBJECTS.find((s) => s.id === id)?.title || id;

// Revision sets: the questions missed in mock exams, one set per subject, plus all of them mixed.
export default function Revise() {
  usePage('Revision sets');
  const [counts, setCounts] = useState(null);
  useEffect(() => { loadRevision().then((r) => setCounts(revisionCounts(r))).catch(() => setCounts({ by: {}, total: 0 })); }, []);
  const subjects = counts ? JAMB_SUBJECTS.filter((s) => counts.by[s.id]) : [];
  return (
    <>
      <div class="lx-top"><a class="lx-round" href="/practice" aria-label="Back" onClick={goBack}><BackIcon /></a></div>
      <header class="bk-head lx-rise">
        <span class="pt-planet big" style={{ background: 'var(--lx-family-bg)' }} aria-hidden="true"><LearnIcon size={34} /></span>
        <h1 class="lx-page-title">Revision sets</h1>
        <p class="pt-sub">Every question you get wrong or leave blank in a mock exam comes here. Get one right {CLEAR_AFTER === 2 ? 'twice' : `${CLEAR_AFTER} times`} in a row and it leaves your set.</p>
      </header>
      {!counts && <span class="lx-skeleton pt-sk" aria-busy="true" />}
      {counts && counts.total === 0 && (
        <section class="pd-card lx-card lx-rise lx-d1 rv-empty" aria-labelledby="rv-none">
          <h2 id="rv-none">Nothing to revise yet</h2>
          <p class="pt-desc">Sit a mock exam. When you submit it, the questions you missed are saved here so you can work on them.</p>
          <a class="lx-btn" href="/learn/mock">Sit a mock exam</a>
        </section>
      )}
      {counts && counts.total > 0 && <>
        <a class="pd-test lx-rise lx-d1" href="/learn/bank/jamb/mix?revise=1">
          <SlowIcon />
          <span><b>All subjects mixed</b><span>{counts.total} question{counts.total === 1 ? '' : 's'} to revise, most missed first</span></span>
          <ChevronIcon />
        </a>
        <ul class="bk-subjects lx-rise lx-d1" aria-label="Revision sets by subject">
          {subjects.map((s) => (
            <li key={s.id}>
              <a class="pt-row" href={`/learn/bank/jamb/${s.id}?revise=1`}>
                <span><b>{title(s.id)}</b><span>{counts.by[s.id]} to revise</span></span>
                <ChevronIcon />
              </a>
            </li>
          ))}
        </ul>
        <a class="pd-test lx-rise lx-d2" href="/learn/mock">
          <SlowIcon />
          <span><b>JAMB mock exam</b><span>Sit another paper to find more to work on</span></span>
          <ChevronIcon />
        </a>
      </>}
      <p class="pd-note">{BANK_NOTE}</p>
    </>
  );
}

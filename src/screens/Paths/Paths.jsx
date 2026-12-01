import { useEffect, useState } from 'preact/hooks';
import { usePage } from '../../app/usePage.js';
import { ChevronIcon, ChatIcon, LearnIcon, PenIcon, CaseIcon } from '../../app/icons.jsx';
import { PATHS, isOpen, loadPath, loadProgress, pathProgress, pathHome, focusPath, pathById } from '../../lib/paths.js';
import { loadProfile } from '../../lib/profile.js';
import './paths.css';

// The four goals, with the same names and descriptions as onboarding.
export const CATEGORIES = [
  { goal: 'e', name: 'Everyday English', desc: 'Talk and understand with confidence', Icon: ChatIcon, tint: 'var(--lx-opposite-bg)', how: 'Meet one new word a day, then review it with flashcards, quizzes, listening and spelling.' },
  { goal: 'x', name: 'Exam preparation', desc: 'IELTS, WAEC, SAT and more', Icon: LearnIcon, tint: 'var(--lx-family-bg)', how: 'Pick your exam, learn its format, practise each skill, then take a timed test.' },
  { goal: 'w', name: 'Better writing', desc: 'Essays, reports, stories and letters', Icon: PenIcon, tint: 'var(--lx-note-bg)', how: 'Learn the layout, study the examples, write your own piece and compare it with a model.' },
  { goal: 'k', name: 'Work and career', desc: 'Emails, meetings and interviews', Icon: CaseIcon, tint: 'var(--lx-info-bg)', how: 'Learn the parts and the tone, practise real situations, and keep templates you can reuse.' }
];

const FORMAT_HINT = {
  x: 'Layouts for WAEC letters and essays, IELTS, SAT and TOEFL tasks',
  w: 'Layouts for essays, stories, reports and letters',
  k: 'Layouts for emails, agendas, minutes and interview answers'
};

export default function Paths() {
  usePage('Courses');
  const profile = loadProfile();
  const mine = profile?.goal || 'e';
  const [progress, setProgress] = useState({});
  useEffect(() => {
    // One path failing to load (offline, not cached yet) must not hide the others' progress.
    Promise.all(PATHS.filter(isOpen).map(async (p) => { try { return [p.id, pathProgress(await loadPath(p.id), await loadProgress(p.id))]; } catch { return [p.id, null]; } }))
      .then((rows) => setProgress(Object.fromEntries(rows))).catch(() => {});
  }, []);
  // Only the role chosen at the start: its own category and courses, nothing from the other roles.
  const ordered = CATEGORIES.filter((c) => c.goal === mine);
  const myCourse = focusPath(mine, profile?.focus);
  const myIds = new Set(PATHS.filter((p) => p.goal === mine).map((p) => p.id));
  const openCount = PATHS.filter((p) => p.goal === mine && isOpen(p)).length;
  // The course to continue: the one in this role furthest along but not finished, else the learner's own course.
  const started = Object.entries(progress).filter(([id, p]) => myIds.has(id) && p && p.done > 0 && p.next).sort((a, b) => b[1].done - a[1].done)[0];
  const contId = started?.[0] || focusPath(mine, profile?.focus);
  const cont = contId && progress[contId] ? { meta: pathById(contId), p: progress[contId] } : null;

  return (
    <>
      <header class="pt-head"><p class="pt-eyebrow">{mine === 'e' ? 'Everyday English' : `${openCount} courses · lessons, tests, certificates`}</p><h1 class="lx-page-title lx-rise">Courses</h1></header>
      {cont?.p?.next && (
        <section class="pt-continue lx-rise lx-d1" aria-labelledby="pt-cont">
          <span class="pt-cont-tag">Continue</span>
          <h2 id="pt-cont">{cont.meta.title}</h2>
          <p>Lesson {cont.p.done + 1} of {cont.p.total} · {cont.p.next.title}</p>
          <span class="lx-bar" aria-hidden="true"><span style={{ width: `${cont.p.percent}%` }} /></span>
          <a class="pt-cont-btn" href={`/learn/path/${contId}/${cont.p.next.id}`}>Keep going</a>
        </section>
      )}
      <div class="pt-cats">
        {ordered.map((c, i) => (
          <section key={c.goal} class={`pt-cat lx-card lx-rise lx-d${Math.min(i + 1, 4)} ${c.goal === mine ? 'mine' : ''}`} aria-labelledby={`pt-${c.goal}`}>
            <div class="pt-cat-head">
              <span class="pt-planet" style={{ background: c.tint }} aria-hidden="true"><c.Icon size={22} /></span>
              <span><h2 id={`pt-${c.goal}`}>{c.name}</h2><span class="pt-desc">{c.desc}</span></span>
              {c.goal === mine && <span class="pt-mine">Your goal</span>}
            </div>
            <p class="pt-how"><b>How it works:</b> {c.how}</p>
            {c.goal === 'e' ? (
              <ul class="pt-list">
                <li><a class="pt-row" href="/learn"><span><b>Word of the day and practice</b><span>Daily words, flashcards, quizzes, listening and spelling</span></span><ChevronIcon /></a></li>
              </ul>
            ) : (
              <ul class="pt-list">
                {PATHS.filter((p) => p.goal === c.goal).sort((a, b) => (b.id === myCourse) - (a.id === myCourse)).map((p) => (
                  <li key={p.id}>
                    {isOpen(p) ? (
                      <a class="pt-row" href={pathHome(p.id)}>
                        <span><b>{p.title}</b>{p.id === myCourse && <span class="pt-yours">Your course</span>}<span>{p.sub}</span>
                          {progress[p.id] && <span class="pt-prog">{progress[p.id].done} of {progress[p.id].total} lessons</span>}
                        </span>
                        <ChevronIcon />
                      </a>
                    ) : (
                      <div class="pt-row soon"><span><b>{p.title}</b><span>{p.sub}</span></span><span class="pt-soon">Coming soon</span></div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
      {mine !== 'e' && <a class="pd-test lx-rise lx-d2" href="/learn/formats"><PenIcon /><span><b>Writing formats</b><span>{FORMAT_HINT[mine]}</span></span><ChevronIcon /></a>}
    </>
  );
}

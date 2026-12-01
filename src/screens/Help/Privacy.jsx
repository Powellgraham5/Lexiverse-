import { goBack } from '../../app/Shell.jsx';
import { usePage } from '../../app/usePage.js';
import { BackIcon } from '../../app/icons.jsx';
import '../Paths/paths.css';
import './help.css';

// What Lexiverse keeps, where it goes and how to remove it, in plain words.
const SECTIONS = [
  ['The short version', [
    'Lexiverse has no accounts, no adverts and no tracking cookies. We do not sell or share your data.',
    'Your progress, saved words, notes, scores and settings stay on your phone, in your browser. We never see them.'
  ]],
  ['What stays on your phone', [
    'Everything you make in Lexiverse: your goal and level, lesson and test results, mock exam answers, saved words and lists, notebook notes, streak and settings.',
    'Copies of dictionary entries, translations and downloaded voices, so the app works offline.',
    'A backup file only exists if you save one from Settings, and it goes wherever you choose to keep it.'
  ]],
  ['What leaves your phone, and why', [
    'Words you look up go to the Free Dictionary API (dictionaryapi.dev) and Datamuse (datamuse.com) to get meanings, rhymes and related words.',
    'Text you translate goes to Lexiverse’s own translator on Cloudflare, which asks MyMemory (mymemory.translated.net) and keeps the result so other learners get it instantly. Translations are not linked to you.',
    'If you download a Yoruba voice, it comes from Hugging Face (huggingface.co); the voice engine comes from jsDelivr (jsdelivr.net). Hausa, Igbo and Pidgin voices come from Lexiverse itself.',
    'A challenge or certificate you share contains only what is shown on it, such as your score and the first name you type.'
  ]],
  ['Visits and errors', [
    'To find and fix problems, Lexiverse counts which screens are opened and records errors: the screen’s address (without anything after a question mark), the error message and where in the code it happened.',
    'No name, account, device ID or cookie is attached. Cloudflare, which hosts Lexiverse, keeps these records for a few days.',
    'If your browser asks sites not to track you (Global Privacy Control or Do Not Track), Lexiverse sends nothing at all.'
  ]],
  ['Removing your data', [
    'To delete everything Lexiverse has stored on a phone, clear this site’s data in your browser settings, or uninstall the app from your home screen.',
    'Save a backup first in Me, then Settings, if you might want your progress again.'
  ]],
  ['Children', [
    'Lexiverse is suitable for secondary school students. It asks for no personal details, and the optional first name on a challenge or certificate stays on the device until you share it.'
  ]]
];

export default function Privacy() {
  usePage('Privacy');
  return (
    <>
      <div class="lx-top"><a class="lx-round" href="/help" aria-label="Back" onClick={goBack}><BackIcon /></a></div>
      <header class="hp-head lx-rise">
        <h1 class="lx-page-title">Privacy</h1>
        <p class="pt-sub">What Lexiverse keeps, where it goes and how to remove it. Updated December 2026.</p>
      </header>
      <div class="hp-groups pv">
        {SECTIONS.map(([title, paras], i) => (
          <section key={title} class={`hp-group lx-card pv-card lx-rise lx-d${Math.min(i + 1, 3)}`} aria-labelledby={`pv-${i}`}>
            <h2 id={`pv-${i}`}>{title}</h2>
            {paras.map((p) => <p key={p}>{p}</p>)}
          </section>
        ))}
      </div>
    </>
  );
}

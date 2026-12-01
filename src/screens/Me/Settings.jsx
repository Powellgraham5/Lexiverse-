import { useRef, useState } from 'preact/hooks';
import { goBack } from '../../app/Shell.jsx';
import { usePage } from '../../app/usePage.js';
import { loadProfile, saveProfile } from '../../lib/profile.js';
import { GOAL_FLOW, LEVEL_NAMES } from '../../lib/goals.js';
import { useSettings } from '../../app/settings-context.jsx';
import { Segmented, Switch, Range } from '../../components/controls.jsx';
import { BackIcon } from '../../app/icons.jsx';
import { toast } from '../../components/toast.jsx';
import { makeBackup, restoreBackup, checkBackup, backupFileName } from '../../lib/backup.js';
import './me.css';

// Settings: what you are learning, how the app looks and reads, and how words sound.
export default function Settings() {
  usePage('Settings');
  const [s, set] = useSettings();
  const [profile, setProfile] = useState(() => loadProfile() || { goal: 'e', level: 2, done: true });
  const flow = GOAL_FLOW[profile.goal] || GOAL_FLOW.e;
  const update = (patch) => { const p = { ...profile, ...patch }; saveProfile(p); setProfile(p); };
  return (
    <>
      <div class="lx-top"><a class="lx-round" href="/me" aria-label="Back to Me" onClick={goBack}><BackIcon /></a></div>
      <h1 class="lx-rise lx-page-title">Settings</h1>

      <h2 class="lx-me-h2 lx-rise lx-d1" id="learning">Your learning</h2>
      <section class="lx-card lx-settings-group me-learning lx-rise lx-d1" aria-labelledby="learning">
        <div class="lx-setting stack">
          <label for="me-goal"><b>Goal</b></label>
          <select id="me-goal" class="me-select" value={profile.goal} onChange={(e) => update({ goal: e.currentTarget.value, focus: null })}>
            {Object.entries(GOAL_FLOW).map(([k, f]) => <option key={k} value={k}>{f.name}</option>)}
          </select>
        </div>
        <div class="lx-setting stack">
          <label for="me-focus"><b>{flow.question}</b></label>
          <select id="me-focus" class="me-select" value={profile.focus || ''} onChange={(e) => update({ focus: e.currentTarget.value || null })}>
            <option value="">Not set</option>
            {flow.options.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
          </select>
        </div>
        <Segmented label="Level" stretch value={profile.level} onChange={(level) => update({ level })}
          options={[1, 2, 3].map((l) => [l, LEVEL_NAMES[l]])} hint="Your daily words follow your goal and level." />
      </section>

      <div class="lx-split even me-split">
      <div class="lx-col">
      <h2 class="lx-me-h2 lx-rise lx-d2" id="seeing">Seeing &amp; reading</h2>
      <section class="lx-card lx-settings-group lx-rise lx-d2" aria-labelledby="seeing">
        <Range label="Text size" min={1} max={2} step={0.1} value={s.textScale}
          onChange={(textScale) => set({ textScale })} format={(v) => `${Math.round(v * 100)}%`} />
        <Segmented stretch label="Reading font" value={s.font} onChange={(font) => set({ font })}
          options={[['inter', 'Inter'], ['reading', 'Hyperlegible'], ['system', 'System']]}
          hint="Atkinson Hyperlegible is designed for low vision." />
        <Switch label="High contrast" hint="Stronger colours and outlines" checked={s.contrast} onChange={(contrast) => set({ contrast })} />
        <Switch label="Reduce motion" hint="Calmer screens, fewer animations" checked={s.motion} onChange={(motion) => set({ motion })} />
      </section>

      </div>
      <div class="lx-col">
      <h2 class="lx-me-h2" id="listening">Listening</h2>
      <section class="lx-card lx-settings-group" aria-labelledby="listening">
        <Switch label="Read words aloud" hint="Speak each word as it opens" checked={s.readAloud} onChange={(readAloud) => set({ readAloud })} />
        <Segmented label="Accent" value={s.accent} onChange={(accent) => set({ accent })} options={[['US', 'US'], ['UK', 'UK']]} />
        <Range label="Speaking speed" min={0.5} max={1.5} step={0.25} value={s.speechRate}
          onChange={(speechRate) => set({ speechRate })} format={(v) => `${v}×`} />
      </section>
      </div>
      </div>

      <YourData />
    </>
  );
}

// Progress lives only on this phone, so learners can keep a copy and move it to another phone.
function YourData() {
  const file = useRef(null);
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    try {
      const blob = new Blob([JSON.stringify(await makeBackup())], { type: 'application/json' });
      const name = backupFileName();
      const asFile = typeof File !== 'undefined' ? new File([blob], name, { type: 'application/json' }) : null;
      if (asFile && navigator.canShare?.({ files: [asFile] })) {
        await navigator.share({ files: [asFile], title: 'Lexiverse backup' }).catch((e) => { if (e?.name !== 'AbortError') throw e; });
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = name;
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }
      toast({ text: 'Backup saved. Keep the file somewhere safe, such as Google Drive or WhatsApp to yourself.', kind: 'success' });
    } catch { toast({ text: "Couldn't make the backup on this device", kind: 'error' }); }
    setBusy(false);
  }
  async function restore(ev) {
    const f = ev.currentTarget.files?.[0];
    ev.currentTarget.value = '';
    if (!f) return;
    try {
      const data = checkBackup(JSON.parse(await f.text()));
      const when = new Date(data.createdAt).toLocaleDateString();
      if (!window.confirm(`Replace the progress on this phone with the backup from ${when}?`)) return;
      await restoreBackup(data);
      toast({ text: 'Progress restored', kind: 'success' });
      setTimeout(() => location.reload(), 900);
    } catch (e) {
      toast({ text: e instanceof SyntaxError ? "This file isn't a Lexiverse backup." : (e?.message || "Couldn't restore this backup"), kind: 'error' });
    }
  }
  return (
    <>
      <h2 class="lx-me-h2" id="data">Your data</h2>
      <section class="lx-card lx-settings-group me-data" aria-labelledby="data">
        <p>Your progress, saved words, notes and scores are kept only on this phone. Save a backup now and then, so you can restore it if you clear your browser or change phones.</p>
        <div class="me-data-row">
          <button type="button" class="lx-btn" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save a backup'}</button>
          <button type="button" class="lx-btn secondary" onClick={() => file.current?.click()}>Restore from a backup</button>
          <input ref={file} type="file" accept="application/json,.json" class="lx-sr" tabindex={-1} aria-hidden="true" onChange={restore} />
        </div>
        <a href="/privacy">How Lexiverse uses your data</a>
      </section>
    </>
  );
}

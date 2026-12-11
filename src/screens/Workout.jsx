import { useEffect, useState } from 'react';
import * as api from '../lib/api';
import { estimateCalories } from '../lib/calories';
import { Icon } from '../icons';

const REST_SECONDS = 90;
const INTENSITY_HINT = {
  light: 'Light: easy pace, long rests (2–3+ min), you can chat freely.',
  moderate: 'Moderate: a normal gym session, 1–2 min rests, breathing harder.',
  vigorous: 'Vigorous: heavy sets near failure, short rests, lots of sweat.',
};
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function Workout({ profile, go }) {
  const [workout, setWorkout] = useState(undefined);
  const [sets, setSets] = useState([]);
  const [last, setLast] = useState({});
  const [library, setLibrary] = useState([]);
  const [newEx, setNewEx] = useState('');
  const [newCat, setNewCat] = useState('');
  const [templates, setTemplates] = useState([]);
  const [msg, setMsg] = useState('');
  const [name, setName] = useState('');
  const [now, setNow] = useState(Date.now());
  const [restEnd, setRestEnd] = useState(null);
  const [err, setErr] = useState('');

  const guard = (fn) => async (...a) => { try { setErr(''); await fn(...a); } catch (e) { setErr(e.message); } };

  const load = guard(async () => {
      const w = await api.getActiveWorkout();
      setWorkout(w);
      setLibrary(await api.listExercises());
      if (w) {
        const ss = await api.getSets(w.id);
        setSets(ss);
        const ids = [...new Set(ss.map((s) => s.exercise_id))];
        const entries = await Promise.all(ids.map(async (id) => [id, await api.lastSetsFor(id, w.id)]));
        setLast(Object.fromEntries(entries));
      } else {
        setTemplates(await api.listTemplates().catch(() => []));
      }
  });

  useEffect(() => {
    load();
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const start = guard(async () => { setWorkout(await api.startWorkout(name.trim())); setSets([]); });
  const startTemplate = guard(async (t) => { await api.startFromTemplate(t); await load(); });
  const removeTemplate = guard(async (t) => {
    if (!confirm(`Delete template "${t.name}"?`)) return;
    await api.deleteTemplate(t.id); setTemplates((ts) => ts.filter((x) => x.id !== t.id));
  });
  const saveTemplate = guard(async () => {
    const tname = prompt('Template name', workout.name);
    if (!tname?.trim()) return;
    const items = [];
    sets.forEach((s) => {
      let it = items.find((i) => i.exercise_id === s.exercise_id);
      if (!it) items.push(it = { exercise_id: s.exercise_id, sets: [] });
      it.sets.push({ reps: Number(s.reps) || 0, weight_kg: Number(s.weight_kg) || 0 });
    });
    await api.createTemplate(tname.trim(), items);
    setMsg(`Saved template "${tname.trim()}".`);
  });

  const addExercise = guard(async (e) => {
    e.preventDefault();
    if (!newEx.trim()) return;
    const ex = await api.ensureExercise(newEx, newCat);
    setLibrary([...library.filter((l) => l.id !== ex.id), ex].sort((a, b) => a.name.localeCompare(b.name)));
    const prev = await api.lastSetsFor(ex.id, workout.id);
    setLast((m) => ({ ...m, [ex.id]: prev }));
    const p = prev[0];
    const row = await api.addSet({ workout_id: workout.id, exercise_id: ex.id, set_no: 1, reps: p?.reps ?? 8, weight_kg: p?.weight_kg ?? 20 });
    setSets((s) => [...s, row]); setNewEx(''); setNewCat('');
  });

  const addSet = guard(async (exId) => {
    const mine = sets.filter((s) => s.exercise_id === exId);
    const prevMine = mine[mine.length - 1];
    const n = mine.length + 1;
    const hint = last[exId]?.find((l) => l.set_no === n) || prevMine;
    const row = await api.addSet({ workout_id: workout.id, exercise_id: exId, set_no: n, reps: hint?.reps ?? 8, weight_kg: hint?.weight_kg ?? 20 });
    setSets((s) => [...s, row]);
  });

  const edit = (id, patch) => setSets((ss) => ss.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const save = guard(async (s) => api.updateSet(s.id, { reps: Number(s.reps) || 0, weight_kg: Number(s.weight_kg) || 0 }));
  const toggle = guard(async (s) => {
    edit(s.id, { done: !s.done });
    await api.updateSet(s.id, { done: !s.done, reps: Number(s.reps) || 0, weight_kg: Number(s.weight_kg) || 0 });
    if (!s.done) setRestEnd(Date.now() + REST_SECONDS * 1000);
  });
  const removeSet = guard(async (s) => { await api.deleteSet(s.id); setSets((ss) => ss.filter((x) => x.id !== s.id)); });

  const finish = guard(async () => {
    const ended = new Date();
    const calories = estimateCalories(profile.body_weight_kg, workout.started_at, ended, workout.intensity);
    await api.updateWorkout(workout.id, { ended_at: ended.toISOString(), calories });
    go('history');
  });
  const discard = guard(async () => {
    if (!confirm('Discard this workout? Its sets will be deleted.')) return;
    await api.deleteWorkout(workout.id); setWorkout(null); setSets([]);
  });
  const setIntensity = guard(async (intensity) => setWorkout(await api.updateWorkout(workout.id, { intensity })));

  if (workout === undefined) return <div className="screen muted">Loading…</div>;

  if (!workout) return (
    <div className="screen">
      <div className="eyebrow">New workout</div>
      <label className="field">Name (optional)<input className="input" placeholder="e.g. Push day" value={name} onChange={(e) => setName(e.target.value)} /></label>
      <button className="btn" onClick={start}>Start empty workout</button>
      <div>
        <div className="eyebrow">Templates</div>
        {templates.length === 0 && <div className="muted" style={{ padding: '10px 0' }}>No templates yet. During a workout, tap "Save as template" to reuse it later.</div>}
        {templates.map((t) => (
          <div className="list-row" key={t.id}>
            <div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{t.name}</div><div className="muted">{t.items.length} exercises · {t.items.reduce((n, i) => n + i.sets.length, 0)} sets</div></div>
            <button className="btn sm" onClick={() => startTemplate(t)}>Start</button>
            <button className="x" onClick={() => removeTemplate(t)} aria-label={`Delete template ${t.name}`}>×</button>
          </div>
        ))}
      </div>
      {err && <div className="error" role="alert">{err}</div>}
    </div>
  );

  const elapsed = Math.max(0, Math.floor((now - new Date(workout.started_at)) / 1000));
  const kcal = estimateCalories(profile.body_weight_kg, workout.started_at, now, workout.intensity);
  const groups = [];
  sets.forEach((s) => { let g = groups.find((x) => x.id === s.exercise_id); if (!g) groups.push(g = { id: s.exercise_id, name: s.exercises?.name, category: s.exercises?.category, sets: [] }); g.sets.push(s); });
  const rest = restEnd ? Math.max(0, Math.ceil((restEnd - now) / 1000)) : 0;

  return (
    <div className="screen">
      <div className="row">
        <div className="eyebrow">{workout.name}</div>
        <button className="btn sm" onClick={finish}>Finish</button>
      </div>
      <div className="stats" style={{ gridTemplateColumns: 'repeat(2, minmax(0,1fr))', background: 'transparent', gap: 12 }}>
        <div style={{ background: 'transparent', padding: 0 }}><div className="big" style={{ fontSize: 64 }}>{clock(elapsed)}</div><div className="muted">elapsed</div></div>
        <div style={{ background: 'transparent', padding: 0 }}><div className="big accent" style={{ fontSize: 64 }}>{kcal}</div><div className="muted">kcal (estimate)</div></div>
      </div>
      <div className="chips" role="group" aria-label="Intensity">
        {['light', 'moderate', 'vigorous'].map((i) => (
          <button key={i} className={`chip ${workout.intensity === i ? 'on' : ''}`} onClick={() => setIntensity(i)}>{i[0].toUpperCase() + i.slice(1)}</button>
        ))}
      </div>
      <div className="muted" style={{ marginTop: -8 }}>{INTENSITY_HINT[workout.intensity] || INTENSITY_HINT.moderate}</div>

      {groups.map((g) => (
        <div className="card" key={g.id}>
          <div className="row">
            <div className="big" style={{ fontSize: 26, fontWeight: 700 }}>{(g.name || '').toUpperCase()}</div>
            {g.category && <span className="chip" style={{ minHeight: 0, padding: '4px 10px', fontSize: 12 }}>{g.category}</span>}
          </div>
          <div className="set-grid muted" style={{ fontWeight: 600, fontSize: 12, letterSpacing: 1 }}><div>SET</div><div>LAST</div><div>KG</div><div>REPS</div><div /><div /></div>
          {g.sets.map((s) => {
            const l = last[g.id]?.find((x) => x.set_no === s.set_no);
            return (
              <div className="set-grid" key={s.id}>
                <div className="big" style={{ fontSize: 22, color: 'var(--muted)' }}>{s.set_no}</div>
                <div className="muted">{l ? `${Number(l.weight_kg)}×${l.reps}` : '—'}</div>
                <input className="input" inputMode="decimal" aria-label={`Set ${s.set_no} weight in kg`} value={s.weight_kg} onChange={(e) => edit(s.id, { weight_kg: e.target.value })} onBlur={() => save(s)} />
                <input className="input" inputMode="numeric" aria-label={`Set ${s.set_no} reps`} value={s.reps} onChange={(e) => edit(s.id, { reps: e.target.value })} onBlur={() => save(s)} />
                <button className={`check ${s.done ? 'on' : ''}`} onClick={() => toggle(s)} aria-label={s.done ? 'Mark set not done' : 'Mark set done'} aria-pressed={!!s.done}><Icon name="check" width={3} /></button>
                <button className="x" onClick={() => removeSet(s)} aria-label={`Delete set ${s.set_no}`}>×</button>
              </div>
            );
          })}
          <button className="btn ghost" style={{ height: 44 }} onClick={() => addSet(g.id)}>+ Add set</button>
        </div>
      ))}

      {rest > 0 && (
        <div className="row rest">
          <div><div className="muted" style={{ letterSpacing: 1, fontWeight: 600 }}>REST</div><div className="big accent" style={{ fontSize: 44 }}>{clock(rest)}</div></div>
          <button className="btn ghost" style={{ height: 44 }} onClick={() => setRestEnd(null)}>Skip</button>
        </div>
      )}

      <form onSubmit={addExercise} style={{ display: 'flex', gap: 8 }}>
        <input className="input" list="exlib" placeholder="Add exercise (e.g. Squat)" aria-label="Exercise name" value={newEx} onChange={(e) => setNewEx(e.target.value)} />
        <datalist id="exlib">{library.map((l) => <option key={l.id} value={l.name} />)}</datalist>
        <button className="btn sm dashed" style={{ flexShrink: 0 }}>+ Add</button>
      </form>
      {newEx.trim() && !library.find((l) => l.name.toLowerCase() === newEx.trim().toLowerCase())?.category && (
        <div className="chips" role="group" aria-label="Muscle group for this exercise">
          {api.CATEGORIES.map((c) => <button type="button" key={c} className={`chip ${newCat === c ? 'on' : ''}`} onClick={() => setNewCat(newCat === c ? '' : c)}>{c}</button>)}
        </div>
      )}
      {err && <div className="error" role="alert">{err}</div>}
      {msg && <div className="muted" role="status">{msg}</div>}
      {sets.length > 0 && <button className="btn ghost" onClick={saveTemplate}>Save as template</button>}
      <button className="btn ghost" onClick={discard}>Discard workout</button>
    </div>
  );
}

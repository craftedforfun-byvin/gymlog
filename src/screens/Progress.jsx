import { useEffect, useMemo, useState } from 'react';
import { listWorkouts } from '../lib/api';

export default function Progress() {
  const [ws, setWs] = useState(null);
  const [pick, setPick] = useState(null);
  const [cat, setCat] = useState('All');
  useEffect(() => { listWorkouts().then(setWs).catch(console.error); }, []);

  const { all, catOf } = useMemo(() => {
    const count = {}, catOf = {};
    (ws || []).forEach((w) => (w.sets || []).forEach((s) => { catOf[s.exercises?.name] = s.exercises?.category || 'Other'; }));
    (ws || []).forEach((w) => new Set((w.sets || []).map((s) => s.exercises?.name)).forEach((n) => { count[n] = (count[n] || 0) + 1; }));
    return { all: Object.keys(count).filter(Boolean).sort((a, b) => count[b] - count[a]), catOf };
  }, [ws]);
  const cats = ['All', ...new Set(all.map((n) => catOf[n]))];
  const names = cat === 'All' ? all : all.filter((n) => catOf[n] === cat);
  const ex = names.includes(pick) ? pick : names[0];

  // Sets per muscle group this month.
  const groupSets = {};
  (ws || []).filter((w) => new Date(w.started_at).getMonth() === new Date().getMonth() && new Date(w.started_at).getFullYear() === new Date().getFullYear())
    .forEach((w) => (w.sets || []).forEach((s) => { const c = s.exercises?.category || 'Other'; groupSets[c] = (groupSets[c] || 0) + 1; }));
  const groupRows = Object.entries(groupSets).sort((a, b) => b[1] - a[1]);
  const groupMax = Math.max(1, ...groupRows.map((r) => r[1]));

  // Top set (heaviest weight, then most reps) per workout, oldest → newest.
  const points = (ws || []).slice().reverse().map((w) => {
    const ss = (w.sets || []).filter((s) => s.exercises?.name === ex);
    if (!ss.length) return null;
    const top = ss.reduce((a, b) => (Number(b.weight_kg) > Number(a.weight_kg) || (Number(b.weight_kg) === Number(a.weight_kg) && b.reps > a.reps) ? b : a));
    return { date: w.started_at, kg: Number(top.weight_kg), reps: top.reps, vol: ss.reduce((t, s) => t + s.weight_kg * s.reps, 0), sets: ss.length };
  }).filter(Boolean);
  const pr = points.reduce((a, b) => (!a || b.kg > a.kg || (b.kg === a.kg && b.reps > a.reps) ? b : a), null);
  const recent = points.slice(-8);
  const max = Math.max(...recent.map((p) => p.kg), 1), min = Math.min(...recent.map((p) => p.kg), max) * 0.8;
  const thisMonth = points.filter((p) => new Date(p.date).getMonth() === new Date().getMonth() && new Date(p.date).getFullYear() === new Date().getFullYear());

  if (ws === null) return <div className="screen muted">Loading…</div>;
  if (!all.length) return <div className="screen"><div className="eyebrow">Progress</div><div className="muted">Finish a workout to see your progress here.</div></div>;

  return (
    <div className="screen">
      {cats.length > 2 && <div className="chips" role="group" aria-label="Muscle group">{cats.map((c) => <button key={c} className={`chip ${c === cat ? 'on' : ''}`} style={c === cat ? {} : { background: 'transparent', border: '1px solid #3a3a3a' }} onClick={() => setCat(c)}>{c}</button>)}</div>}
      <div className="chips">{names.map((n) => <button key={n} className={`chip ${n === ex ? 'on' : ''}`} onClick={() => setPick(n)}>{n}</button>)}</div>
      <div>
        <div className="eyebrow">Personal record</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span className="big accent" style={{ fontSize: 112 }}>{pr.kg}</span>
          <span className="big" style={{ fontSize: 36, color: 'var(--dim)', fontWeight: 700 }}>KG × {pr.reps}</span>
        </div>
        {points.length > 1 && <div style={{ color: 'var(--good)', fontWeight: 600, fontSize: 14 }}>{pr.kg - points[0].kg >= 0 ? '+' : ''}{pr.kg - points[0].kg} kg since your first session</div>}
      </div>
      <div className="card">
        <div className="muted" style={{ letterSpacing: 1, fontWeight: 600 }}>TOP SET · LAST {recent.length} SESSIONS</div>
        <div className="chart">
          {recent.map((p, i) => (
            <div key={i}>{p.kg}<span style={{ height: `${Math.max(6, ((p.kg - min) / (max - min || 1)) * 110)}px` }} /></div>
          ))}
        </div>
      </div>
      <div className="row" style={{ borderTop: '1px solid var(--field)', paddingTop: 12 }}>
        <div><div className="big" style={{ fontSize: 40 }}>{Math.round(thisMonth.reduce((t, p) => t + p.vol, 0)).toLocaleString()}</div><div className="muted">kg volume this month</div></div>
        <div><div className="big" style={{ fontSize: 40 }}>{thisMonth.reduce((t, p) => t + p.sets, 0)}</div><div className="muted">sets this month</div></div>
      </div>
      {groupRows.length > 0 && (
        <div className="card">
          <div className="muted" style={{ letterSpacing: 1, fontWeight: 600 }}>SETS BY MUSCLE GROUP · THIS MONTH</div>
          {groupRows.map(([c, n]) => (
            <div key={c} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 32px', gap: 10, alignItems: 'center', fontSize: 14 }}>
              <div>{c}</div>
              <div className="bar"><div style={{ width: `${(n / groupMax) * 100}%` }} /></div>
              <div className="big" style={{ fontSize: 18, textAlign: 'right' }}>{n}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

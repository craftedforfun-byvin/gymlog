import { useEffect, useState } from 'react';
import { listWorkouts } from '../lib/api';

const startOfWeek = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
const fmtDate = (d) => new Date(d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
export const minutes = (w) => Math.round((new Date(w.ended_at) - new Date(w.started_at)) / 60000);
export const volume = (w) => (w.sets || []).reduce((t, s) => t + Number(s.weight_kg) * s.reps, 0);

function streak(workouts) {
  const days = new Set(workouts.map((w) => new Date(w.started_at).toDateString()));
  let n = 0; const d = new Date();
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  while (days.has(d.toDateString())) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export default function Home({ profile, go }) {
  const [ws, setWs] = useState(null);
  useEffect(() => { listWorkouts().then(setWs).catch(console.error); }, []);
  const week = (ws || []).filter((w) => new Date(w.started_at) >= startOfWeek());
  const goal = profile.weekly_goal || 4;
  const kcal = week.reduce((t, w) => t + (w.calories || 0), 0);
  const mins = week.reduce((t, w) => t + minutes(w), 0);
  const vol = week.reduce((t, w) => t + volume(w), 0);
  const s = streak(ws || []);

  return (
    <div className="screen home">
      <div className="row">
        <div className="eyebrow">{fmtDate(new Date())}</div>
        {s > 0 && <div className="eyebrow accent">{s}-day streak</div>}
      </div>
      <div>
        <div className="eyebrow">This week</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
          <span className="big accent" style={{ fontSize: 128 }}>{week.length}</span>
          <span className="big" style={{ fontSize: 40, color: 'var(--dim)' }}>/ {goal} WORKOUTS</span>
        </div>
        <div className="bar" style={{ marginTop: 10 }}><div style={{ width: `${Math.min(100, (week.length / goal) * 100)}%` }} /></div>
      </div>
      <div className="stats">
        <div><div className="big" style={{ fontSize: 34 }}>{kcal.toLocaleString()}</div><div className="muted">kcal burned</div></div>
        <div><div className="big" style={{ fontSize: 34 }}>{Math.floor(mins / 60)}:{String(mins % 60).padStart(2, '0')}</div><div className="muted">hours trained</div></div>
        <div><div className="big" style={{ fontSize: 34 }}>{(vol / 1000).toFixed(1)}<span style={{ fontSize: 18 }}>t</span></div><div className="muted">volume lifted</div></div>
      </div>
      <button className="btn" style={{ height: 60, fontSize: 24 }} onClick={() => go('workout')}>Start workout</button>
      <div>
        <div className="eyebrow">Recent</div>
        {ws === null && <div className="muted">Loading…</div>}
        {ws?.length === 0 && <div className="muted" style={{ padding: '12px 0' }}>No workouts yet. Start your first one!</div>}
        {(ws || []).slice(0, 3).map((w) => (
          <div className="list-row" key={w.id}>
            <div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{w.name}</div><div className="muted">{fmtDate(w.started_at)} · {minutes(w)} min</div></div>
            <div className="big accent" style={{ fontSize: 22 }}>{w.calories ?? 0} kcal</div>
          </div>
        ))}
      </div>
    </div>
  );
}

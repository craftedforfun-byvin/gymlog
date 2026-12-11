import { useEffect, useState } from 'react';
import { listWorkouts, deleteWorkout } from '../lib/api';
import { exportCSV, exportJSON } from '../lib/export';
import { minutes } from './Home';

export default function History() {
  const [ws, setWs] = useState(null);
  const [open, setOpen] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { listWorkouts().then(setWs).catch((e) => setErr(e.message)); }, []);

  const month = (ws || []).filter((w) => { const d = new Date(w.started_at), n = new Date(); return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear(); });
  const remove = async (w) => {
    if (!confirm(`Delete "${w.name}"? This can't be undone.`)) return;
    try { await deleteWorkout(w.id); setWs(ws.filter((x) => x.id !== w.id)); } catch (e) { setErr(e.message); }
  };

  return (
    <div className="screen">
      <div className="eyebrow">{new Date().toLocaleDateString(undefined, { month: 'long' })}</div>
      <div style={{ display: 'flex', gap: 24 }}>
        <div><div className="big" style={{ fontSize: 72 }}>{month.length}</div><div className="muted">workouts</div></div>
        <div><div className="big accent" style={{ fontSize: 72 }}>{month.reduce((t, w) => t + (w.calories || 0), 0).toLocaleString()}</div><div className="muted">kcal burned</div></div>
      </div>
      {err && <div className="error" role="alert">{err}</div>}
      <div>
        {ws === null && <div className="muted">Loading…</div>}
        {ws?.length === 0 && <div className="muted">No finished workouts yet.</div>}
        {(ws || []).map((w) => {
          const d = new Date(w.started_at);
          const byEx = {};
          (w.sets || []).forEach((s) => { (byEx[s.exercises?.name] ||= []).push(s); });
          return (
            <div key={w.id}>
              <button className="list-row" style={{ width: '100%', background: 'none', border: 0, borderBottom: '1px solid var(--field)', textAlign: 'left' }}
                onClick={() => setOpen(open === w.id ? null : w.id)} aria-expanded={open === w.id}>
                <div style={{ width: 44, textAlign: 'center' }}>
                  <div className="muted" style={{ fontSize: 11 }}>{d.toLocaleDateString(undefined, { month: 'short' }).toUpperCase()}</div>
                  <div className="big" style={{ fontSize: 28, fontWeight: 700 }}>{String(d.getDate()).padStart(2, '0')}</div>
                </div>
                <div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{w.name}</div><div className="muted">{minutes(w)} min · {Object.keys(byEx).length} exercises</div></div>
                <div className="big accent" style={{ fontSize: 22, fontWeight: 700 }}>{w.calories ?? 0}</div>
              </button>
              {open === w.id && (
                <div className="card" style={{ margin: '8px 0' }}>
                  {Object.entries(byEx).map(([name, ss]) => (
                    <div key={name}><div style={{ fontWeight: 600 }}>{name}</div>
                      <div className="muted">{ss.sort((a, b) => a.set_no - b.set_no).map((s) => `${Number(s.weight_kg)}kg×${s.reps}`).join(' · ')}</div></div>
                  ))}
                  <button className="btn ghost" style={{ height: 44, color: '#ff8a80' }} onClick={() => remove(w)}>Delete workout</button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {ws?.length > 0 && (
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn ghost" style={{ flex: 1 }} onClick={() => exportCSV(ws)}>Export CSV</button>
          <button className="btn ghost" style={{ flex: 1 }} onClick={() => exportJSON(ws)}>Export JSON</button>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { saveProfile } from '../lib/api';

export default function Profile({ user, profile, setProfile }) {
  const [weight, setWeight] = useState(profile.body_weight_kg ?? 70);
  const [goal, setGoal] = useState(profile.weekly_goal ?? 4);
  const [msg, setMsg] = useState('');

  const save = async (e) => {
    e.preventDefault();
    try { setProfile(await saveProfile(user.id, { body_weight_kg: Number(weight), weekly_goal: Number(goal) })); setMsg('Saved.'); }
    catch (err) { setMsg(err.message); }
  };

  return (
    <form className="screen" onSubmit={save}>
      <div className="eyebrow">Profile</div>
      <div className="muted">{user.email}</div>
      <label className="field">Body weight (kg), used for calorie estimates
        <input className="input" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} /></label>
      <label className="field">Weekly workout goal
        <input className="input" inputMode="numeric" value={goal} onChange={(e) => setGoal(e.target.value)} /></label>
      <button className="btn">Save</button>
      {msg && <div className="muted" role="status">{msg}</div>}
      <div className="muted">Calories = MET × body weight × hours (light 3.5, moderate 5, vigorous 6). It's an estimate, usually within ±20–30%.</div>
      <button type="button" className="btn ghost" onClick={() => supabase.auth.signOut()}>Log out</button>
    </form>
  );
}

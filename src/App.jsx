import { useEffect, useState } from 'react';
import { supabase, configured } from './lib/supabase';
import { getProfile } from './lib/api';
import { Icon } from './icons';
import Auth from './screens/Auth';
import Home from './screens/Home';
import Workout from './screens/Workout';
import History from './screens/History';
import Progress from './screens/Progress';
import Profile from './screens/Profile';

const TABS = [['home', 'Home'], ['workout', 'Workout'], ['history', 'History'], ['progress', 'Progress'], ['profile', 'Profile']];

export default function App() {
  const [session, setSession] = useState(undefined);
  const [profile, setProfile] = useState(null);
  const [tab, setTab] = useState('home');

  useEffect(() => {
    if (!configured) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user) getProfile(session.user.id).then(setProfile).catch(console.error);
    else setProfile(null);
  }, [session]);

  if (!configured) return (
    <div className="app"><div className="screen">
      <div className="eyebrow">Setup needed</div>
      <p>Copy <code>.env.example</code> to <code>.env</code> and add your Supabase URL and anon key, then restart <code>npm run dev</code>.</p>
    </div></div>
  );
  if (session === undefined) return <div className="app" />;
  if (!session) return <Auth />;
  if (!profile) return <div className="app"><div className="screen muted">Loading…</div></div>;

  const props = { user: session.user, profile, setProfile, go: setTab };
  return (
    <div className="app">
      {tab === 'home' && <Home {...props} />}
      {tab === 'workout' && <Workout {...props} />}
      {tab === 'history' && <History {...props} />}
      {tab === 'progress' && <Progress {...props} />}
      {tab === 'profile' && <Profile {...props} />}
      <nav className="tabs">
        {TABS.map(([id, label]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined}>
            <Icon name={id} />{label.toUpperCase()}
          </button>
        ))}
      </nav>
    </div>
  );
}

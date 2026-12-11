import { supabase } from './supabase';

const ok = ({ data, error }) => { if (error) throw error; return data; };

export const getProfile = async (userId) => {
  const row = ok(await supabase.from('profiles').select('*').eq('id', userId).maybeSingle());
  if (row) return row;
  return ok(await supabase.from('profiles').insert({ id: userId }).select().single());
};
export const saveProfile = async (userId, patch) =>
  ok(await supabase.from('profiles').update(patch).eq('id', userId).select().single());

export const listExercises = async () =>
  ok(await supabase.from('exercises').select('*').order('name'));
export const CATEGORIES = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Cardio', 'Other'];
export const ensureExercise = async (name, category) => {
  const clean = name.trim();
  const found = ok(await supabase.from('exercises').select('*').ilike('name', clean).maybeSingle());
  if (found && category && !found.category) return updateExercise(found.id, { category });
  return found ?? ok(await supabase.from('exercises').insert({ name: clean, category: category || null }).select().single());
};
export const updateExercise = async (id, patch) =>
  ok(await supabase.from('exercises').update(patch).eq('id', id).select().single());

export const getActiveWorkout = async () =>
  ok(await supabase.from('workouts').select('*').is('ended_at', null)
    .order('started_at', { ascending: false }).limit(1).maybeSingle());
export const startWorkout = async (name) =>
  ok(await supabase.from('workouts').insert({ name: name || 'Workout' }).select().single());
export const updateWorkout = async (id, patch) =>
  ok(await supabase.from('workouts').update(patch).eq('id', id).select().single());
export const deleteWorkout = async (id) => ok(await supabase.from('workouts').delete().eq('id', id));

export const listWorkouts = async () =>
  ok(await supabase.from('workouts').select('*, sets(*, exercises(name, category))')
    .not('ended_at', 'is', null).order('started_at', { ascending: false }));

export const getSets = async (workoutId) =>
  ok(await supabase.from('sets').select('*, exercises(name, category)').eq('workout_id', workoutId)
    .order('created_at'));
export const addSet = async (row) => ok(await supabase.from('sets').insert(row).select('*, exercises(name, category)').single());
export const updateSet = async (id, patch) => ok(await supabase.from('sets').update(patch).eq('id', id));
export const deleteSet = async (id) => ok(await supabase.from('sets').delete().eq('id', id));

// Sets from the most recent finished workout containing this exercise ("last time").
export const lastSetsFor = async (exerciseId, excludeWorkoutId) => {
  const rows = ok(await supabase.from('sets').select('set_no, reps, weight_kg, workout_id, workouts!inner(started_at, ended_at)')
    .eq('exercise_id', exerciseId).neq('workout_id', excludeWorkoutId).not('workouts.ended_at', 'is', null)
    .order('created_at', { ascending: false }).limit(30));
  if (!rows.length) return [];
  const wid = rows[0].workout_id;
  return rows.filter((r) => r.workout_id === wid).sort((a, b) => a.set_no - b.set_no);
};

// Templates: items = [{ exercise_id, sets: [{ reps, weight_kg }] }]
export const listTemplates = async () =>
  ok(await supabase.from('templates').select('*').order('name'));
export const createTemplate = async (name, items) =>
  ok(await supabase.from('templates').insert({ name, items }).select().single());
export const deleteTemplate = async (id) => ok(await supabase.from('templates').delete().eq('id', id));
export const startFromTemplate = async (t) => {
  const w = await startWorkout(t.name);
  const rows = t.items.flatMap((it) => it.sets.map((st, i) => ({
    workout_id: w.id, exercise_id: it.exercise_id, set_no: i + 1, reps: st.reps, weight_kg: st.weight_kg })));
  if (rows.length) ok(await supabase.from('sets').insert(rows));
  return w;
};

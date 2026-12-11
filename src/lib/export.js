const download = (name, text, type) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
};
const stamp = () => new Date().toISOString().slice(0, 10);

export function exportJSON(workouts) {
  download(`gymlog-${stamp()}.json`, JSON.stringify(workouts, null, 2), 'application/json');
}

export function exportCSV(workouts) {
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['date', 'workout', 'exercise', 'set', 'weight_kg', 'reps', 'duration_min', 'calories']];
  workouts.forEach((w) => {
    const mins = Math.round((new Date(w.ended_at) - new Date(w.started_at)) / 60000);
    [...(w.sets || [])].sort((a, b) => a.created_at.localeCompare(b.created_at)).forEach((s) =>
      rows.push([w.started_at, w.name, s.exercises?.name, s.set_no, s.weight_kg, s.reps, mins, w.calories]));
  });
  download(`gymlog-${stamp()}.csv`, rows.map((r) => r.map(q).join(',')).join('\n'), 'text/csv');
}

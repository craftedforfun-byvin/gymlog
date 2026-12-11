// calories = MET × body weight (kg) × hours. An estimate, typically ±20–30%.
export const MET = { light: 3.5, moderate: 5, vigorous: 6 };

export function estimateCalories(bodyWeightKg, startedAt, endedAt = new Date(), intensity = 'moderate') {
  const hours = Math.max(0, (new Date(endedAt) - new Date(startedAt)) / 36e5);
  return Math.round((MET[intensity] ?? MET.moderate) * (Number(bodyWeightKg) || 70) * hours);
}

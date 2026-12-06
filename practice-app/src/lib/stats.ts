import { addDays, dayKey } from './dates';
import type { Session } from './store';

export function minutesByDay(sessions: Session[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const s of sessions) {
    const k = dayKey(s.startedAt);
    map.set(k, (map.get(k) ?? 0) + s.seconds / 60);
  }
  return map;
}

/** Скільки днів поспіль були заняття. Якщо сьогодні ще не займався, серія рахується від учора. */
export function streak(sessions: Session[]): number {
  const days = minutesByDay(sessions);
  let d = new Date();
  if (!days.has(dayKey(d))) d = addDays(d, -1);
  let n = 0;
  while (days.has(dayKey(d))) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export function lastNDays(sessions: Session[], n: number) {
  const days = minutesByDay(sessions);
  const today = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = addDays(today, i - (n - 1));
    return { date: d, key: dayKey(d), minutes: days.get(dayKey(d)) ?? 0 };
  });
}

export function minutesByCategory(sessions: Session[]) {
  const map = new Map<string, number>();
  for (const s of sessions) map.set(s.category, (map.get(s.category) ?? 0) + s.seconds / 60);
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

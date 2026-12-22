import { addDays, weekdayOf } from '@mealapp/core';

/** Today's calendar date in India, whatever the phone's time zone. */
export const istToday = (now = Date.now()): string => new Date(now + 5.5 * 3_600_000).toISOString().slice(0, 10);

/** The Monday a new plan starts on: today if it's Monday, else the coming one. */
export function weekToPlan(today: string): string {
  let d = today;
  while (weekdayOf(d) !== 'mon') d = addDays(d, 1);
  return d;
}

export const weekIsOver = (weekOf: string, today: string): boolean => today > addDays(weekOf, 6);

/** Today's place in the week (Monday = 0), or 0 when the week hasn't started. */
export function dayIndex(weekOf: string, today: string): number {
  for (let i = 0; i < 7; i++) if (addDays(weekOf, i) === today) return i;
  return 0;
}

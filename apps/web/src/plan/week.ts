import { addDaysIso, weekdayOfIso } from '@/clock/clock';
import { MEAL_TIMES } from '@/clock/meal-times';
import { WEEKDAYS_EN, WEEKDAYS_SHORT } from '@/i18n/plan';

/**
 * A household's week runs Monday to Sunday (founder decision, Dec 2026). A week planned part-way through
 * covers the days left in it; from the weekend on, the coming week is planned instead, whole.
 */

const FRIDAY = 4;

export const mondayOf = (iso: string): string => addDaysIso(iso, -weekdayOfIso(iso));

/** The Monday of the week to show. A saved week that hasn't begun yet (planned at the weekend) is kept until it does. */
export function weekStart(saved: string | null, today: string): string {
  const monday = mondayOf(today);
  const next = addDaysIso(monday, 7);
  return saved === next ? next : monday;
}

/** With no plan yet: the week to plan. This one, or the next when only the weekend is left of it. */
export function weekToPlan({ iso, minutes }: { iso: string; minutes: number }): string {
  const day = weekdayOfIso(iso);
  const weekend = day > FRIDAY || (day === FRIDAY && minutes >= MEAL_TIMES.dinner_until);
  return addDaysIso(mondayOf(iso), weekend ? 7 : 0);
}

export interface Place {
  /** Today's place in the week, 0 to 6 (0 before it starts, 6 after it ends). */
  day: number;
  /** Minutes into that day; 0 before the week starts, when none of its meals has passed. */
  minutes: number;
  /** Days until the week starts; 0 once it has. */
  ahead: number;
}

export function placeIn(weekOf: string, { iso, minutes }: { iso: string; minutes: number }): Place {
  const gap = (Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${weekOf}T00:00:00Z`)) / 86_400_000 || 0;
  return gap < 0 ? { day: 0, minutes: 0, ahead: -gap } : { day: Math.min(6, gap), minutes, ahead: 0 };
}

/** The weekday (Monday = 0) of a day of the week. */
export const weekdayAt = (weekOf: string, day: number): number => (weekdayOfIso(weekOf) + day) % 7;
/** The day of the week a weekday falls on. Every weekday is in it once. */
export const dayOfWeekday = (weekOf: string, weekday: number): number => (weekday - weekdayOfIso(weekOf) + 7) % 7;

export const dayName = (weekOf: string, day: number): string => WEEKDAYS_EN[weekdayAt(weekOf, day)]!;
export const dayShort = (weekOf: string, day: number): string => WEEKDAYS_SHORT[weekdayAt(weekOf, day)]!;

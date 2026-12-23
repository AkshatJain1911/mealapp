/**
 * A week planned when there was none: the first ever, or back after a break. Weeks run Monday to Sunday,
 * so it covers the days left in this one, or the whole of the next from the weekend on (week.ts). Today's
 * meals whose time has passed are left out.
 *
 * The household's first plan ever has all of Sunday down as eating out: most people do, and it takes
 * one tap to cook after all. Later weeks don't assume it.
 */
import { SLOT_ORDER, type Household, type Weekday } from '@mealapp/core';
import { freshPlan, standing, startWeekOn, withPlan, type AppDoc } from '@/store/doc';
import { planFromToday } from './from-today';
import { skipKey } from './keys';
import { planSource } from './source';
import type { PlanState, SkipKey } from './types';
import { dayOfWeekday, placeIn, weekToPlan, weekdayAt } from './week';

const WEEKDAYS: readonly Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const SUNDAY = 6;

/** Days the plan should expect to be eaten out: Sunday in the first plan ever, else the days already set so. */
export function awayDays(doc: AppDoc): Weekday[] {
  const plan = doc.week.plan;
  if (!plan) return doc.planned ? [] : ['sun'];
  return plan.week.days.flatMap((d, i) => {
    const slots = SLOT_ORDER.filter((s) => d.meals[s]);
    return slots.length && slots.every((s) => doc.week.out[skipKey(i, s)]) ? [WEEKDAYS[weekdayAt(plan.week.week_of, i)]!] : [];
  });
}

/** The week startWeek begins. Days already gone count as eaten out, so the week's paneer, meat and fish fall on the days left. */
export function weekFrom(household: Household, doc: AppDoc, now: { iso: string; minutes: number }): PlanState {
  const start = weekToPlan(now);
  const gone = WEEKDAYS.slice(0, placeIn(start, now).day);
  return freshPlan(start, (weekOf, never) => planSource.makePlan(household, weekOf, never, [...new Set([...gone, ...awayDays(doc)])]), doc.never);
}

/** Every meal of a day set to eating out, in the plan and on Home. */
function eatOutDay(plan: PlanState, out: AppDoc['week']['out'], day: number): { plan: PlanState; out: AppDoc['week']['out'] } {
  const keys = SLOT_ORDER.filter((s) => plan.week.days[day]!.meals[s]).map((s) => skipKey(day, s));
  const on = Object.fromEntries(keys.map((k) => [k, true as const]));
  return { plan: { ...plan, skipped: { ...plan.skipped, ...on } }, out: { ...out, ...on } };
}

/** `fresh`: from weekFrom. */
export function startWeek(cur: AppDoc, fresh: PlanState, now: { iso: string; minutes: number }): AppDoc {
  const start = fresh.week.week_of;
  const doc = startWeekOn(cur, start);
  const at = placeIn(start, now);
  let plan = planFromToday(fresh, at.day, at.minutes, doc.week.tonight);
  let out = doc.week.out;
  // "Eating out tonight", said before there was a plan.
  for (const k of Object.keys(out) as SkipKey[]) plan = { ...plan, skipped: { ...plan.skipped, [k]: true } };
  if (!cur.planned) ({ plan, out } = eatOutDay(plan, out, dayOfWeekday(start, SUNDAY)));
  return standing.apply(withPlan({ ...doc, week: { ...doc.week, out } }, plan));
}

/**
 * A week planned from today: days already gone have no meals, and today keeps only the meals whose
 * time hasn't passed (MEAL_TIMES). Used when there is no plan this week: a first-time user, or someone
 * back after a break. "Just help me with tonight" can put its pick in as today's dinner.
 */
import { addDays, type Day, type MealSlot } from '@mealapp/core';
import { MEAL_TIMES } from '@/clock/meal-times';
import { mealOf, pickKey } from './keys';
import { currentHousehold } from './household';
import { planSource } from './source';
import type { PlanState, SwapSlot } from './types';

export function passedSlots(minutes: number): Set<MealSlot> {
  const out = new Set<MealSlot>();
  if (minutes >= MEAL_TIMES.breakfast_until) out.add('breakfast');
  if (minutes >= MEAL_TIMES.lunch_until) out.add('lunch');
  if (minutes >= MEAL_TIMES.dinner_until) {
    out.add('snack');
    out.add('dinner');
  }
  return out;
}

/** The meals of a whole week that `days` leaves out. */
const leftOut = (whole: PlanState, days: readonly Day[]): NonNullable<PlanState['gone']> =>
  Object.fromEntries(whole.week.days.flatMap((d, i) => {
    const meals = Object.fromEntries(Object.entries(d.meals).filter(([slot]) => !days[i]!.meals[slot as MealSlot]));
    return Object.keys(meals).length ? [[i, meals]] : [];
  }));

/** For a plan saved before `gone` was kept. `whole`: the same week, planned in full. */
export const withGone = (p: PlanState, whole: PlanState): PlanState => ({ ...p, gone: leftOut(whole, p.week.days) });

/** Monday to Sunday with the meals that had passed put back in: to look at only. */
export const wholeWeek = (p: PlanState): PlanState =>
  p.gone ? { ...p, week: { ...p.week, days: p.week.days.map((d, i) => ({ ...d, meals: { ...p.gone![i], ...d.meals } })) } } : p;

export function planFromToday(fresh: PlanState, today: number, minutes: number, tonight?: { dish_id: string } | null): PlanState {
  const passed = passedSlots(minutes);
  const days: Day[] = fresh.week.days.map((d, i) => {
    if (i < today) return { ...d, meals: {} };
    if (i > today) return d;
    const meals: Day['meals'] = {};
    for (const [slot, meal] of Object.entries(d.meals) as [MealSlot, NonNullable<Day['meals'][MealSlot]>][]) {
      if (!passed.has(slot)) meals[slot] = meal;
    }
    if (tonight) meals.dinner = planSource.serve('dinner', tonight.dish_id);
    return { ...d, meals };
  });
  return { ...fresh, week: { ...fresh.week, days }, picks: tonight ? { [pickKey(today, 'dinner')]: true as const } : {}, skipped: {}, gone: leftOut(fresh, days) };
}

/** A day with nothing planned (before a plan that started mid-week). */
export const isUnplanned = (p: PlanState, day: number): boolean => Object.keys(p.week.days[day]?.meals ?? {}).length === 0;

/** A week with nothing planned: for the grocery list when there is no plan yet. */
export function emptyPlanFor(weekOf: string): PlanState {
  const days: Day[] = Array.from({ length: 7 }, (_, i) => ({ date: addDays(weekOf, i), meals: {} }));
  return { household: currentHousehold(), week: { week_of: weekOf, days }, picks: {}, skipped: {}, never: {}, spins: 0 };
}

/**
 * The week planned again for new answers, from now on: days gone by, meals whose time has passed and
 * meals already cooked stay as they were (they were eaten, and may be counted in Money saved).
 */
export function replanFromNow(old: PlanState, fresh: PlanState, today: number, minutes: number, done: (day: number, slot: MealSlot) => boolean): PlanState {
  const passed = passedSlots(minutes);
  const stays = (i: number, slot: MealSlot) => i < today || (i === today && passed.has(slot)) || done(i, slot);
  const days = fresh.week.days.map((d, i): Day => {
    const was = old.week.days[i];
    if (!was || i < today) return was ?? d;
    const meals: Day['meals'] = {};
    for (const slot of ['breakfast', 'lunch', 'snack', 'dinner'] as const) {
      const meal = (stays(i, slot) ? was : d).meals[slot];
      if (meal) meals[slot] = meal;
    }
    return { ...d, meals };
  });
  const keep = <T,>(o: Readonly<Record<string, T>>) =>
    Object.fromEntries(Object.entries(o).filter(([k]) => { const [i, s] = k.split(':'); return stays(Number(i), mealOf(s as SwapSlot)); }));
  return { ...fresh, week: { ...fresh.week, days }, picks: keep(old.picks as Record<string, true>), skipped: keep(old.skipped as Record<string, true>), gone: leftOut(fresh, days) };
}

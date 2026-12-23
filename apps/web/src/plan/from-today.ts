/**
 * A week planned from today: days already gone have no meals, and today keeps only the meals whose
 * time hasn't passed (MEAL_TIMES). Used when there is no plan this week: a first-time user, or someone
 * back after a break. "Just help me with tonight" can put its pick in as today's dinner.
 */
import { addDays, type Day, type MealSlot } from '@mealapp/core';
import { MEAL_TIMES } from '@/clock/meal-times';
import { pickKey } from './keys';
import { currentHousehold } from './household';
import { dinnerMeal } from './mock-data';
import type { PlanState } from './types';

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

export function planFromToday(fresh: PlanState, today: number, minutes: number, tonight?: { dish_id: string } | null): PlanState {
  const passed = passedSlots(minutes);
  const days: Day[] = fresh.week.days.map((d, i) => {
    if (i < today) return { ...d, meals: {} };
    if (i > today) return d;
    const meals: Day['meals'] = {};
    for (const [slot, meal] of Object.entries(d.meals) as [MealSlot, NonNullable<Day['meals'][MealSlot]>][]) {
      if (!passed.has(slot)) meals[slot] = meal;
    }
    if (tonight) meals.dinner = dinnerMeal(tonight.dish_id, null);
    return { ...d, meals };
  });
  return { ...fresh, week: { ...fresh.week, days }, picks: tonight ? { [pickKey(today, 'dinner')]: true as const } : {}, skipped: {} };
}

/** A day with nothing planned (before a plan that started mid-week). */
export const isUnplanned = (p: PlanState, day: number): boolean => Object.keys(p.week.days[day]?.meals ?? {}).length === 0;

/** A week with nothing planned: for the grocery list when there is no plan yet. */
export function emptyPlanFor(weekOf: string): PlanState {
  const days: Day[] = Array.from({ length: 7 }, (_, i) => ({ date: addDays(weekOf, i), meals: {} }));
  return { household: currentHousehold(), week: { week_of: weekOf, days }, picks: {}, skipped: {}, never: {}, spins: 0 };
}

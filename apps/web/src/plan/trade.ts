/**
 * Trading a meal with another day ("Swap with another day" on Today, and "Move it" after a skipped
 * lunch). Pure. A trade is offered only when both days still keep the planner's rules that this mock
 * can check, and no leftover dinner breaks:
 *
 *  - the same meal on both days, neither skipped, cooked or eaten out, neither the leftovers night;
 *  - it is the main meal on both days or on neither (a dinner is the main meal when lunch isn't planned);
 *  - a dinner that is the lunch sabzi carried forward never trades on its own;
 *  - lunches trade only between days whose dinners work the same way: both carried forward (the
 *    dinner goes with its lunch) or both their own dish;
 *  - afterwards, on both days: no dish twice, at most one rice meal (mixed regime: the mock household
 *    has no home state), a dry sabzi on a rice lunch still carries forward to dinner, and lunch +
 *    dinner cooking within 120 minutes (the plan's PLACEHOLDER minutes).
 *
 * Not checked (core's validateDay needs dataset dishes; the mock's aren't all there): the variety
 * cap, the vegetable-family rule and the heavy-dish limits.
 */
import type { Day, Meal, MealSlot } from '@mealapp/core';
import { CATALOGUE } from '@/groceries/build-list';
import { MOCK_COSTS } from './mock-data';
import { pickKey, skipKey } from './keys';
import { planSource as src } from './source';
import type { DayDishes, PlanState, SwapSlot } from './types';
import { lunchMinutes } from './view';

export const COOK_CAP_MINS = 120;

/** True when a meal can't move: cooked, eaten out, or its time has passed. */
export type Locked = (day: number, meal: MealSlot) => boolean;

const SLOTS_OF: Record<MealSlot, SwapSlot[]> = { breakfast: ['breakfast'], lunch: ['dal', 'sabzi'], snack: ['snack'], dinner: ['dinner'] };

function riceMeals(day: Day, d: DayDishes): number {
  let n = 0;
  if (d.base?.rice) n++;
  for (const slot of ['breakfast', 'dinner', 'snack'] as const) {
    const m = day.meals[slot];
    if (m?.shape === 'standalone' && CATALOGUE.dishes.get(m.dish_id)?.counts_as_rice_meal) n++;
    if (m?.shape === 'plate' && m.base_id === 'plain-rice') n++;
  }
  return n;
}

function cookMins(d: DayDishes): number {
  const lunch = d.dal || d.sabzi ? lunchMinutes(d) : 0;
  const dinner = d.dinner ? (d.carry ? MOCK_COSTS.carry_mins : d.dinner.prep_mins) : 0;
  return lunch + dinner;
}

/** The planner's rules this mock can check, for one day. */
export function dayKeepsRules(s: PlanState, day: number): boolean {
  const d = src.dayDishes(s, day);
  const ids = [d.breakfast, d.dal, d.sabzi, d.snack, d.carry ? null : d.dinner].filter((x) => x !== null).map((x) => x!.id);
  if (new Set(ids).size !== ids.length) return false;
  if (riceMeals(s.week.days[day]!, d) > 1) return false;
  if (d.base?.rice && d.sabzi?.kind === 'dry' && !d.carry && !s.skipped[skipKey(day, 'dinner')]) return false;
  return cookMins(d) <= COOK_CAP_MINS;
}

function movable(s: PlanState, day: number, meal: MealSlot, locked: Locked): boolean {
  const m = s.week.days[day]?.meals[meal];
  if (!m || m.shape === 'leftovers' || s.skipped[skipKey(day, meal)] || locked(day, meal)) return false;
  if (meal === 'dinner' && src.dayDishes(s, day).carry) return false;
  return true;
}

export function canTrade(s: PlanState, a: number, b: number, meal: MealSlot, locked: Locked): boolean {
  if (a === b || !movable(s, a, meal, locked) || !movable(s, b, meal, locked)) return false;
  if ((src.dayDishes(s, a).main === meal) !== (src.dayDishes(s, b).main === meal)) return false;
  if (meal === 'lunch') {
    const ca = src.dayDishes(s, a).carry;
    if (ca !== src.dayDishes(s, b).carry) return false;
    // A carried-forward dinner goes with its lunch, so it must be free to move too.
    if (ca && (!movableCarry(s, a, locked) || !movableCarry(s, b, locked))) return false;
  }
  const next = applyTrade(s, a, b, meal);
  return dayKeepsRules(next, a) && dayKeepsRules(next, b);
}

const movableCarry = (s: PlanState, day: number, locked: Locked) => !s.skipped[skipKey(day, 'dinner')] && !locked(day, 'dinner');

/** The plan with `meal` traded between days a and b (a carried-forward dinner goes with its lunch). */
export function applyTrade(s: PlanState, a: number, b: number, meal: MealSlot): PlanState {
  const slots: MealSlot[] = meal === 'lunch' && src.dayDishes(s, a).carry && src.dayDishes(s, b).carry ? ['lunch', 'dinner'] : [meal];
  const days = s.week.days.map((d) => ({ ...d, meals: { ...d.meals } }));
  for (const slot of slots) {
    const ma = s.week.days[a]!.meals[slot] as Meal | undefined;
    const mb = s.week.days[b]!.meals[slot] as Meal | undefined;
    if (mb) days[a]!.meals[slot] = mb as never;
    else delete days[a]!.meals[slot];
    if (ma) days[b]!.meals[slot] = ma as never;
    else delete days[b]!.meals[slot];
  }
  // The user's picks move with their dishes.
  const picks = { ...s.picks };
  const main = src.dayDishes(s, a).main;
  for (const slot of slots.flatMap((x) => (x === main ? SLOTS_OF.lunch : SLOTS_OF[x]))) {
    const ka = pickKey(a, slot);
    const kb = pickKey(b, slot);
    const pa = picks[ka];
    const pb = picks[kb];
    delete picks[ka];
    delete picks[kb];
    if (pb) picks[ka] = true;
    if (pa) picks[kb] = true;
  }
  return { ...s, week: { ...s.week, days }, picks };
}

/** Days after `from` whose `meal` can trade with day `day`'s. */
export function tradeDays(s: PlanState, day: number, meal: MealSlot, from: number, locked: Locked): number[] {
  const out: number[] = [];
  for (let b = from + 1; b < s.week.days.length; b++) if (canTrade(s, day, b, meal, locked)) out.push(b);
  return out;
}

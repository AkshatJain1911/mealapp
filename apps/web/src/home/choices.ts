/**
 * "Not feeling this?": the choices, in order. Pure.
 *  a. Swap with another day: trades that keep the planner's rules (plan/trade.ts).
 *  b. Cook from what's at home ("Made with basics" before anything is bought): alternatives whose
 *     every ingredient is had.
 *  c. Something new: other alternatives, with exactly what's missing and its estimated cost.
 *  (d. Eating out is a button under the list.)
 * The mood buttons filter all three.
 */
import { cuisineFit, dietAllows, effectiveDiet, seasonFit, seasonOf, type Household } from '@mealapp/core';
import { dishes, type Dish } from '@mealapp/data';
import { LEFTOVERS_ID } from '@/plan/mock-data';
import { catalogue } from '@/plan/planner-source';
import { planSource as src } from '@/plan/source';
import { tradeDays, type Locked } from '@/plan/trade';
import type { PlanDish, PlanState, SwapSlot } from '@/plan/types';
import { fitsMood, isBasic, keeps, packCost, type Mood } from './dishes';
import type { MainSlot } from './model';

export interface TradeChoice {
  day: number;
  /** The other day's dish for this meal, which comes to today. */
  dish: PlanDish;
}

export interface NewChoice {
  dish: PlanDish;
  missing: string[];
  /** Estimated cost of one pack of each missing item, paise. */
  cost_paise: number;
}

export interface Choices {
  /** What a home or new pick replaces in the plan: the lunch sabzi (else the dal), or the meal's dish. */
  slot: SwapSlot | null;
  trade: TradeChoice[];
  home: PlanDish[];
  fresh: NewChoice[];
}

export const LIMIT = 3;

/** Is this ingredient at home? */
export type Have = (id: string) => boolean;

/**
 * Before anything is bought, "at home" means this week's list items that keep (staples, masalas),
 * plus anything unticked as "already have it". After buying, it means what was bought plus those.
 * Basics (oil, salt, masalas) are always counted as had, as on the grocery list.
 */
export function haveFrom(args: {
  bought: Readonly<Record<string, number>> | null;
  off: Readonly<Record<string, true>>;
  listIds: ReadonlySet<string>;
}): Have {
  const { bought, off, listIds } = args;
  return (id) => isBasic(id) || off[id] === true || (bought ? (bought[id] ?? 0) > 0 : listIds.has(id) && keeps(id));
}

/** With no plan: staples and masalas count as at home, plus "already have it" ticks. */
export const haveWithoutPlan = (off: Readonly<Record<string, true>>): Have => (id) => isBasic(id) || keeps(id) || off[id] === true;

/** A dish and what would have to be bought for it; null without a recipe (we can't say what it needs). */
function withMissing(dish: PlanDish, have: Have, ingredientsOf: (id: string) => string[]): NewChoice | null {
  const ids = ingredientsOf(dish.id);
  if (ids.length === 0) return null;
  const missing = [...new Set(ids.filter((id) => !have(id)))];
  return { dish, missing, cost_paise: missing.reduce((n, id) => n + packCost(id), 0) };
}

function split(alts: readonly PlanDish[], have: Have, ingredientsOf: (id: string) => string[], mood: Mood): { home: PlanDish[]; fresh: NewChoice[] } {
  const home: PlanDish[] = [];
  const fresh: NewChoice[] = [];
  for (const dish of alts) {
    if (!fitsMood(dish, mood)) continue;
    const c = withMissing(dish, have, ingredientsOf);
    if (!c) continue;
    if (c.missing.length === 0) {
      if (home.length < LIMIT) home.push(dish);
    } else if (fresh.length < LIMIT) {
      fresh.push(c);
    }
  }
  return { home, fresh };
}

/** Where a meal's dish is swapped: the day's main meal (lunch, or dinner without lunch) in the dal or sabzi place. */
export function swapSlotFor(p: PlanState, day: number, meal: MainSlot): SwapSlot | null {
  const d = src.dayDishes(p, day);
  if (meal !== d.main) return meal === 'lunch' ? null : meal;
  return d.sabzi ? 'sabzi' : d.dal ? 'dal' : null;
}

export function choicesFor(a: {
  plan: PlanState;
  day: number;
  meal: MainSlot;
  locked: Locked;
  mood: Mood;
  have: Have;
  ingredientsOf: (id: string) => string[];
}): Choices {
  const { plan, day, meal, mood } = a;
  const slot = swapSlotFor(plan, day, meal);
  const trade: TradeChoice[] = [];
  for (const b of tradeDays(plan, day, meal, day, a.locked)) {
    const d = src.dayDishes(plan, b);
    const dish = meal === d.main ? d.sabzi ?? d.dal : meal === 'lunch' ? null : d[meal];
    if (dish && fitsMood(dish, mood)) trade.push({ day: b, dish });
  }
  const alts = slot ? src.getAlternatives(plan, day, slot).map((x) => x.dish).filter((x) => x.id !== LEFTOVERS_ID) : [];
  return { slot, trade, ...split(alts, a.have, a.ingredientsOf, mood) };
}

/** "Or make this tonight": every dish the planner's rules allow instead of today's dinner, and its place in the plan. */
export function dinnerIdeas(plan: PlanState, day: number): { slot: SwapSlot; dishes: PlanDish[] } | null {
  const slot = swapSlotFor(plan, day, 'dinner');
  return slot && { slot, dishes: src.getAlternatives(plan, day, slot).map((x) => x.dish).filter((x) => x.id !== LEFTOVERS_ID) };
}
export const ideaChoice = withMissing;

/** "Just help me with tonight", with no plan: any dinner this household eats today, its cuisines first, never the "never" ones. */
export function tonightChoices(a: { household: Household; date: string; never: Readonly<Record<string, true>>; mood: Mood; have: Have; ingredientsOf: (id: string) => string[] }): Choices {
  const diet = effectiveDiet(a.household, a.date);
  const season = seasonOf(a.date);
  // Among equals, a dish from their own region before one eaten everywhere.
  const isLocal = (d: Dish) => d.regions.some((r) => (a.household.cuisines as readonly string[]).includes(r));
  const pool = dishes
    // It is for tonight, so nothing that has to soak overnight first.
    .filter((d) => d.meal_slots.includes('dinner') && d.course !== 'dal' && !d.occasion && !d.soak_overnight && dietAllows(diet, d.type) && cuisineFit(d, a.household) > -2 && seasonFit(d, season, catalogue) >= 0 && !a.never[d.id])
    .sort((x, y) => cuisineFit(y, a.household) - cuisineFit(x, a.household) || Number(isLocal(y)) - Number(isLocal(x)))
    .flatMap((d) => src.dish(d.id) ?? []);
  return { slot: 'dinner', trade: [], ...split(pool, a.have, a.ingredientsOf, a.mood) };
}

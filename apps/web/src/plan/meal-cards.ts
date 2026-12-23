/**
 * The first look at a week (first-week-screen.tsx), as data: one meal as a plate, and the dishes it can be
 * changed to. Changes are held to the planner's rules (planner-source.ts). Pure.
 */
import { cuisineFit, mealBaseId, mealDishIds, perUnitRecipe, seasonFit, seasonOf, validateDay, type Day, type Meal } from '@mealapp/core';
import { dishes, isPulseCourse, type Dish } from '@mealapp/data';
import { GROCERY_PHOTOS } from '@/groceries/grocery-photos';
import { pickKey, skipKey } from './keys';
import { mealNutrition } from './nutrition';
import {
  LEFTOVERS_ID, byFit, catalogue as cat, isPaneer, mealDish, oneDishMeals, options, plannerSource as src, rightKind, servings, sidesOf, toPlanBase, toPlanDish, withDay,
} from './planner-source';
import type { MealSlot, PickKey, PlanBase, PlanDish, PlanState, Side, SwapSlot } from './types';

export interface MealFacts {
  kcal: number;
  protein_g: number;
  mins: number;
}

export interface MealCard {
  /** The dishes, the main one first: a thali's dal then its sabzi, else the one dish. */
  dal: PlanDish | null;
  dish: PlanDish;
  base: PlanBase | null;
  sides: Side[];
  /** Lunch's sabzi again, with fresh rotis or rice. */
  carry: boolean;
  /** The leftovers night: nothing to cook. */
  leftovers: boolean;
  /** Chosen by the user. */
  picked: { dal: boolean; dish: boolean };
  /** Null for the leftovers night. */
  facts: MealFacts | null;
  /** Up to three ingredients worth a photo, by id. */
  made: string[];
}

/** How each dish of a meal is changed: a thali's dal and sabzi apart, any other meal whole. */
export function slotsOf(state: PlanState, day: number, meal: MealSlot): SwapSlot[] {
  const d = src.dayDishes(state, day);
  if (meal !== d.main) return meal === 'lunch' ? [] : [meal];
  if (d.dal && d.sabzi) return ['dal', 'sabzi'];
  return d.dal ? ['dal'] : d.sabzi ? ['sabzi'] : d.main === 'dinner' && d.dinner ? ['dinner'] : [];
}

/** One adult's piece of these, in grams: enough to order them by how much of the dish they are. */
const PIECE_G: Readonly<Record<string, number>> = { eggs: 50, lemon: 40, coconut: 300, pav: 40, bread: 30, banana: 100, apple: 150, papad: 10 };
/** In nearly everything: shown only when there is little else. */
const MINOR = new Set(['ginger', 'garlic', 'green-chilli', 'curry-leaves', 'coriander-leaves', 'lemon']);

function madeOf(d: Dish): string[] {
  const grams = (x: { ingredient_id: string; qty_per_serving: number }) => x.qty_per_serving * (PIECE_G[x.ingredient_id] ?? 1);
  const seen = perUnitRecipe(d, cat).filter((x) => GROCERY_PHOTOS[x.ingredient_id]).sort((a, b) => grams(b) - grams(a)).map((x) => x.ingredient_id);
  return [...seen.filter((x) => !MINOR.has(x)), ...seen.filter((x) => MINOR.has(x))];
}

function made(ids: readonly string[]): string[] {
  const [first, second] = ids.map((id) => cat.dishes.get(id)).filter((d): d is Dish => !!d).map(madeOf);
  if (!first) return [];
  if (!second) return first.slice(0, 3);
  // A thali: two from the sabzi, one from the dal.
  const of = second.slice(0, 2);
  return [...of, ...first.filter((x) => !of.includes(x)).slice(0, 3 - of.length)];
}

/** One planned meal, or null when the day doesn't have it. A meal eaten out still says what it would be. */
export function mealCard(state: PlanState, day: number, meal: MealSlot): MealCard | null {
  const m = state.week.days[day]?.meals[meal];
  const slots = slotsOf(state, day, meal);
  if (!m || !slots.length) return null;
  const d = src.dayDishes(state, day);
  const two = slots.length === 2;
  const dish = two ? d.sabzi : d[slots[0]!];
  if (!dish) return null;
  const nutrition = mealNutrition(m);
  const picked = (s: SwapSlot) => state.picks[pickKey(day, s)] === true;
  // The full plate is every dish and its base; any other meal's minutes already include its base.
  const mins = meal === d.main && slots[0] !== 'dinner'
    ? (d.dal?.prep_mins ?? 0) + (d.sabzi?.prep_mins ?? 0) + (d.base?.prep_mins ?? 0)
    : src.currentDish(state, day, slots[0]!)?.prep_mins ?? 0;
  return {
    dal: two ? d.dal : null, dish, sides: sidesOf(m), base: toPlanBase(mealBaseId(m)),
    carry: meal === 'dinner' && d.carry, leftovers: m.shape === 'leftovers',
    picked: { dal: two && picked('dal'), dish: two ? picked('sabzi') : slots.some(picked) || (meal === 'dinner' && d.carry && picked('sabzi')) },
    facts: nutrition && { ...nutrition, mins },
    made: made(mealDishIds(m)),
  };
}

// ─── What it can be changed to ────────────────────────────────────────────────────────────────

export interface Choice {
  /** Unique within a list. */
  key: string;
  dish: PlanDish;
  /** What it comes on, for its plate: null for a part of a thali. */
  base: PlanBase | null;
  /** The whole week with it. */
  state: PlanState;
  facts: MealFacts | null;
  /** What is planned now. */
  now: boolean;
}

const choice = (key: string, dish: PlanDish, state: PlanState, day: number, meal: MealSlot, now = false): Choice => {
  const m = state.week.days[day]!.meals[meal]!;
  return { key, dish, state, now, base: m.shape === 'plate' ? toPlanBase(m.base_id) : null, facts: mealCard(state, day, meal)?.facts ?? null };
};

/** The planned dish, then the best-fitting others for its place (a dal for a dal, a breakfast for a breakfast). */
export function ownChoices(state: PlanState, day: number, meal: MealSlot, slot: SwapSlot, limit = 8): Choice[] {
  const cur = src.dayDishes(state, day)[slot];
  if (!cur) return [];
  return [
    choice(cur.id, cur, state, day, meal, true),
    ...options(state, day, slot, { costs: false }).slice(0, limit).map((o) => choice(o.dish.id, o.dish, src.applySwap(state, day, slot, o.dish.id).state, day, meal)),
  ];
}

/** The week with one whole meal replaced, and that meal down as the user's pick. */
export function withMeal(state: PlanState, day: number, meal: MealSlot, m: Meal): PlanState {
  const d = state.week.days[day]!;
  const next = withDay(state, day, { ...d, meals: { ...d.meals, [meal]: m } });
  const picks: Partial<Record<PickKey, true>> = { ...state.picks };
  for (const s of slotsOf(state, day, meal)) delete picks[pickKey(day, s)];
  for (const s of slotsOf(next, day, meal)) picks[pickKey(day, s)] = true;
  return { ...next, picks };
}

const cooked = (state: PlanState, day: number, d: Day): Day =>
  ({ ...d, meals: Object.fromEntries(Object.entries(d.meals).filter(([m]) => !state.skipped[skipKey(day, m as MealSlot)])) });

/** The rules a day breaks, by name, over the meals that are cooked. A meal the day doesn't have isn't one. */
export function broken(state: PlanState, day: number, d: Day = state.week.days[day]!): string[] {
  return validateDay(cooked(state, day, d), state.household, cat).map((v) => v.code).filter((c) => c !== 'slot_missing');
}

/** With this meal cooked at home: what a choice for it is judged by, since choosing it ends "eating out". */
const atHome = (state: PlanState, day: number, meal: MealSlot): PlanState => src.restoreMeal(state, day, meal).state;

/**
 * Dishes from the other meals, for someone who wants lunch's food at breakfast: anything that isn't
 * already offered, on its own base. Every rule but "this is a breakfast dish" still holds: diet, veg
 * days, no plain rice at breakfast, the day's cooking time.
 */
export function otherChoices(state: PlanState, day: number, meal: MealSlot, limit = 8): Choice[] {
  const now = state.week.days[day]!;
  const cur = now.meals[meal];
  const slots = slotsOf(state, day, meal);
  if (!cur || !slots.length) return [];
  const card = src.dayDishes(state, day);
  const days = state.week.days;
  const taken = new Set(days.flatMap((d) => Object.values(d.meals).flatMap((m) => (m ? mealDishIds(m) : []))));
  const paneerElsewhere = servings(days.filter((_, i) => i !== day), isPaneer);
  const cooking = atHome(state, day, meal);
  const allowed = new Set([...broken(cooking, day), 'dish_not_for_slot', 'dry_sabzi_not_carried']);
  const base = mealBaseId(cur);
  const found = [];
  for (const d of dishes) {
    if (taken.has(d.id) || state.never[d.id] || d.occasion || d.meal_slots.every((s) => s === 'snack')) continue;
    if (slots.some((s) => card[s] && rightKind(now, s, card[s], d))) continue; // offered already
    if (isPaneer(d) && paneerElsewhere + 1 > 1) continue; // paneer once a week
    for (const m of oneDishMeals(meal, d, base)) {
      const next: Day = { ...now, meals: { ...now.meals, [meal]: m } };
      if (!broken(cooking, day, next).every((c) => allowed.has(c))) continue;
      found.push({ m, whole: d.course === 'standalone', dish: mealDish(m, now.date) ?? toPlanDish(d, now.date), themed: false, cuisine: cuisineFit(d, state.household), season: seasonFit(d, seasonOf(now.date), cat) });
      break;
    }
  }
  // A dish that is a meal by itself first (khichdi, dosa), then a sabzi or a dal with its bread or rice.
  return found.sort((a, b) => Number(b.whole) - Number(a.whole) || byFit(a, b)).slice(0, limit)
    .map((o) => choice(`other:${o.dish.id}`, o.dish, withMeal(state, day, meal, o.m), day, meal));
}

/** The thali the week came with, for a meal since changed to one dish: the way back to it. */
export function originalChoice(state: PlanState, day: number, meal: MealSlot, first: Meal | undefined): Choice | null {
  if (first?.shape !== 'thali' || state.week.days[day]!.meals[meal]?.shape === 'thali') return null;
  const next = withMeal(state, day, meal, first);
  const allowed = new Set([...broken(atHome(state, day, meal), day), 'dry_sabzi_not_carried']);
  if (!broken(atHome(next, day, meal), day).every((c) => allowed.has(c))) return null;
  const dal = cat.dishes.get(first.dal_id);
  return dal && isPulseCourse(dal.course) ? choice(`first:${dal.id}`, toPlanDish(dal), next, day, meal) : null;
}

export { LEFTOVERS_ID };

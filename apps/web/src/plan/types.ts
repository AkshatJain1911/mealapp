import type { Diet, Household, Meal, MealSlot, Theme, Week, Weekday } from '@mealapp/core';

export type { Diet, MealSlot, Theme, Week };

/**
 * What the swap sheet can change. Lunch is a thali, so its dal and its sabzi are swapped separately;
 * every other meal is one dish.
 */
export type SwapSlot = 'breakfast' | 'dal' | 'sabzi' | 'snack' | 'dinner';

/** What a dish can stand in for. A dry sabzi is swapped for a dry one while a dal is on the plate. */
export type DishKind = 'breakfast' | 'dal' | 'dry' | 'gravy' | 'dinner' | 'snack';

/** How a dish is drawn: one bowl, two breads with a side, a flat dosa or chilla, or three small bowls. */
export type PlateShape = 'bowl' | 'bread' | 'flat' | 'three';

/** A dish as the plan screen needs it: names, what it costs and takes, and how to draw it. */
export interface PlanDish {
  id: string;
  name: string;
  name_hi: string;
  kind: DishKind;
  /** Minutes from raw ingredients to plate, pressure-cooking included. For a one-dish meal, its base too. */
  prep_mins: number;
  /** Mock only: the real plan is costed as one shopping list, not dish by dish. */
  cost_paise?: number;
  color: string;
  fleck: string;
  shape: PlateShape;
  light: boolean;
  protein: boolean;
  in_season: boolean;
  paneer: boolean;
  /** Mock only: the dish already carries curd (kadhi), so lunch comes with papad instead of dahi. */
  has_curd?: boolean;
  side?: Side;
}

export interface Side {
  id?: string;
  name: string;
  name_hi: string;
}

/** What a plate is served on: rice, phulka, puri, makki roti. */
export interface PlanBase {
  id: string;
  name: string;
  name_hi: string;
  prep_mins: number;
  /** Mock only. */
  cost_paise?: number;
  rice: boolean;
  color: string;
  fleck: string;
}

/** Keys of picks: `${dayIndex}:${SwapSlot}`. Keys of skipped: `${dayIndex}:${MealSlot}`. */
export type PickKey = `${number}:${SwapSlot}`;
export type SkipKey = `${number}:${MealSlot}`;

/**
 * Everything a change can touch, and therefore everything Undo restores in one go.
 * `week` is core's Week: meals are core Meals (thali, plate, standalone, leftovers).
 */
export interface PlanState {
  /** Who the week was planned for. When the onboarding answers no longer match it, the week is planned again. */
  household: Household;
  week: Week;
  /** Dishes the user chose. Shuffle keeps them. */
  picks: Readonly<Partial<Record<PickKey, true>>>;
  /** Meals the user isn't cooking. Removed from the cost and the cook's menu; the row stays. */
  skipped: Readonly<Partial<Record<SkipKey, true>>>;
  /** Dishes never to suggest again, by id. */
  never: Readonly<Record<string, true>>;
  /** How many shuffles so far; varies what the next shuffle picks. */
  spins: number;
  /**
   * Meals whose time had passed when the week was planned, by day: shown faded so the week is whole
   * (wholeWeek), and never in `week`, so they are not bought, cooked or counted.
   */
  gone?: Readonly<Record<number, Week['days'][number]['meals']>>;
}

export type PlanHousehold = Pick<Household, 'members' | 'diet' | 'budget_per_person_weekly_paise'>;

/** A day's dishes, read off core's Meal shapes. Meals the household doesn't plan are null. */
export interface DayDishes {
  /** The meal dal, sabzi, base and sides belong to: lunch, or dinner for a household that doesn't plan lunch. */
  main: 'lunch' | 'dinner';
  breakfast: PlanDish | null;
  dal: PlanDish | null;
  /** The sabzi, or the whole dish when the main meal is a single one that isn't a dal (biryani, pav bhaji). */
  sabzi: PlanDish | null;
  /** null when the main meal is a dish on its own. */
  base: PlanBase | null;
  sides: Side[];
  snack: PlanDish | null;
  /** The dinner after a planned lunch. When `carry`, this is the lunch sabzi, eaten again with a fresh base. */
  dinner: PlanDish | null;
  dinner_base: PlanBase | null;
  carry: boolean;
  /** Whether the day still serves its theme: not after a swap away from it, nor when its meal isn't planned. */
  themed: boolean;
}

/** An amount to cook with, as bought, in the ingredient's own unit. */
export interface CookQty {
  id: string;
  qty: number;
  unit: 'g' | 'ml' | 'piece';
}

interface Named {
  id: string;
  name: string;
  name_hi: string;
}

export interface CookItem extends Named {
  mins: number;
  quantities: CookQty[];
  /** Cooked now for a later meal today as well. */
  both: boolean;
  /** Cooked earlier today: only heated here. */
  reheat: boolean;
}

export interface CookMeal {
  slot: MealSlot;
  leftovers: boolean;
  dishes: CookItem[];
  /** `count` is how many to make, where a piece has a known weight (phulka). */
  base: (Named & { count: number | null; quantities: CookQty[] }) | null;
  /** Quantities only for the sides that are cooked. */
  sides: (Named & { quantities: CookQty[] })[];
}

/** Everything the cook needs for a day, skipped meals left out. No words: cook-message.ts writes them. */
export interface CookDay {
  date: string;
  people: number;
  /** A veg day for a household that otherwise eats egg or meat. */
  vegDay: boolean;
  meals: CookMeal[];
  /** To put in water this evening, for tomorrow. */
  soak: CookQty[];
}

/** One person's food at a meal, for the cook: another dish (one plate), or the meal's dish made differently. */
export type CookAddon =
  | { kind: 'dish' | 'no_og'; dish: Named }
  /** `id` is `way:dish`, to find the note in the cook's language; `note` is English. */
  | { kind: 'note'; dish: Named; id: string; note: string };

/** The household's own recipe for a dish on the day's menu, for the cook. */
export interface CookRecipe {
  dish: Named;
  people: number;
  /** How many people the recipe was written for. */
  serves: number;
  /** Already adjusted to `people`. */
  ingredients: string[];
  /** As written; `otherAmount`: it names an amount for `serves`, not `people`, so the message says so. */
  steps: { text: string; otherAmount: boolean }[];
}

/** What the cook's message adds to the plan. */
export interface CookExtras {
  addons: Partial<Record<MealSlot, CookAddon[]>>;
  recipes: CookRecipe[];
}

export interface Alternative {
  dish: PlanDish;
  /** Change in the whole week's total, re-totalled. A carried-forward sabzi counts twice. */
  delta_paise: number;
}

export type ChangeEffect =
  | { type: 'swap'; slot: SwapSlot; dish: PlanDish; linked: boolean; leftDrySabzi: PlanDish | null }
  | { type: 'skip' }
  | { type: 'restore' }
  | { type: 'never'; removed: PlanDish; replacement: PlanDish | null }
  | { type: 'shuffle'; keptPicks: boolean };

export interface ChangeResult {
  state: PlanState;
  effect: ChangeEffect;
}

/**
 * The only thing the plan UI talks to: planner-source.ts (core's planner), or the mock in tests.
 * Every function is pure: state in, state out.
 */
export interface PlanSource {
  /**
   * Plans the 7 days from `weekOf` (any weekday), leaving out dishes on the "never" list. `away`: weekdays
   * expected to be eaten out; planned too, but the week's meat, fish and paneer go to the other days.
   */
  makePlan(household: Household, weekOf: string, never?: PlanState['never'], away?: readonly Weekday[]): PlanState;
  /** Whether a plan read from storage can still be shown. */
  isUsable(state: PlanState): boolean;
  /** Any dish a plan can hold, including ones only a household's own pick puts there ("Want something specific?"). */
  dish(id: string): PlanDish | undefined;
  /** A dish as a meal of its own: on its base (phulka first) when it needs one. */
  serve(slot: MealSlot, dishId: string): Meal;
  dayDishes(state: PlanState, day: number): DayDishes;
  /** What the swap sheet is swapping (a carried-forward dinner reads as its sabzi, reheated). */
  currentDish(state: PlanState, day: number, slot: SwapSlot): PlanDish | null;
  /** The right kind for the slot, not already in the week, not "never", paneer at most once a week. */
  getAlternatives(state: PlanState, day: number, slot: SwapSlot): Alternative[];
  applySwap(state: PlanState, day: number, slot: SwapSlot, dishId: string): ChangeResult;
  skipMeal(state: PlanState, day: number, meal: MealSlot): ChangeResult;
  restoreMeal(state: PlanState, day: number, meal: MealSlot): ChangeResult;
  neverSuggest(state: PlanState, day: number, slot: SwapSlot): ChangeResult;
  shuffleDay(state: PlanState, day: number): ChangeResult;
  /** What to put in water on the evening of this day, and the meals tomorrow it is for. */
  soakTonight(state: PlanState, day: number): { what: string[]; meals: MealSlot[] } | null;
  /** The day as the cook needs it: what to make, for whom, and how much of everything. */
  cookDay(state: PlanState, day: number): CookDay;
  /** The week's cost in paise, skipped meals left out. */
  total(state: PlanState): number;
}

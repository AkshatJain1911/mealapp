import type { Diet, MealSlot, PortionSize, Theme, Week } from '@mealapp/core';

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
  /** Hands-on minutes. PLACEHOLDER from the design file, not measured. */
  prep_mins: number;
  /** One sitting for the whole household, in paise. PLACEHOLDER from the design file, not a seed price. */
  cost_paise: number;
  color: string;
  fleck: string;
  shape: PlateShape;
  light: boolean;
  protein: boolean;
  in_season: boolean;
  paneer: boolean;
  /** The dish already carries curd (kadhi): lunch comes with papad instead of dahi. */
  has_curd?: boolean;
  side?: { name: string; name_hi: string };
}

/** The lunch base. Decided by the dal (rice) or the sabzi (makki roti with saag), else phulka. */
export interface PlanBase {
  id: string;
  name: string;
  name_hi: string;
  /** For the household, one sitting, paise. PLACEHOLDER. */
  cost_paise: number;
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
  week: Week;
  /** Dishes the user chose. Shuffle keeps them. */
  picks: Readonly<Partial<Record<PickKey, true>>>;
  /** Meals the user isn't cooking. Removed from the cost and the cook's menu; the row stays. */
  skipped: Readonly<Partial<Record<SkipKey, true>>>;
  /** Dishes never to suggest again, by id. */
  never: Readonly<Record<string, true>>;
  /** How many shuffles so far; varies what the next shuffle picks. */
  spins: number;
}

export interface PlanHousehold {
  members: PortionSize[];
  diet: Diet;
  /** PLACEHOLDER budget from the design file (₹1,800 a head, ₹5,400 for three). */
  budget_per_person_weekly_paise: number;
}

export interface WeekPlan {
  household: PlanHousehold;
  state: PlanState;
}

/** The lunch and dinner of a day, read off core's Meal shapes. */
export interface DayDishes {
  breakfast: PlanDish | null;
  dal: PlanDish | null;
  sabzi: PlanDish | null;
  base: PlanBase | null;
  snack: PlanDish | null;
  /** The dinner dish. When `carry`, this is the lunch sabzi, eaten again with fresh phulka. */
  dinner: PlanDish | null;
  carry: boolean;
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
 * The only thing the plan UI talks to. The mock implements it from the design file's data; the real
 * planner can replace it without touching a component. Every function is pure: state in, state out.
 */
export interface PlanSource {
  /** The week starting on `weekOf` (a Monday, IST). Without it, the design's week (28 Dec 2026). */
  getWeekPlan(weekOf?: string): WeekPlan;
  dish(id: string): PlanDish | undefined;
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
  /** The week's cost in paise, skipped meals left out. */
  total(state: PlanState): number;
}

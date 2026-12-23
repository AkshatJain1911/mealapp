import type { Accompaniment, Base, Dish, DishType, Ingredient, Kitchen, MealSlot, PriceSeed, Region } from '@mealapp/data';

export type { MealSlot };

/** The meals of a day in eating order. */
export const SLOT_ORDER: readonly MealSlot[] = ['breakfast', 'lunch', 'snack', 'dinner'];

/**
 * What one sitting is, for every person in the household. Rice and roti never share a meal.
 *
 *  thali      — the day's main meal: one dal + one sabzi on ONE base (roti or rice). The dal decides the
 *               base (rajma, kadhi, sambar → rice); a dry sabzi goes with either.
 *  plate      — one dish on one base: the lunch sabzi carried forward to dinner with fresh rotis, a quick
 *               egg bhurji with roti, or a special chole-puri.
 *  standalone — the whole meal with no base: poha, khichdi, dosa, biryani; every snack.
 *  leftovers  — the weekly no-plan sitting. Nothing is cooked or ordered for it.
 *
 * validateDay() checks what types can't see: courses, textures, bases, the rice cap and the
 * one-main-session rule.
 */
export type Meal =
  | { shape: 'thali'; slot: 'lunch' | 'dinner'; base_id: string; dal_id: string; sabzi_id: string }
  | { shape: 'plate'; slot: MealSlot; base_id: string; dish_id: string }
  | { shape: 'standalone'; slot: MealSlot; dish_id: string }
  | { shape: 'leftovers'; slot: 'lunch' | 'dinner' };

export type MealShape = Meal['shape'];

/** The dishes a meal serves, in plate order (dal first). Leftovers serve none. */
export function mealDishIds(m: Meal): string[] {
  switch (m.shape) {
    case 'thali': return [m.dal_id, m.sabzi_id];
    case 'plate': case 'standalone': return [m.dish_id];
    case 'leftovers': return [];
  }
}

export const mealBaseId = (m: Meal): string | undefined => (m.shape === 'thali' || m.shape === 'plate' ? m.base_id : undefined);

/**
 * Themed days narrow each day's choice, the way Indian home planners do.
 *  dal             — dal-chawal day: the thali goes on rice with an everyday dal
 *  one_pot         — khichdi, tehri, pulao, curd rice for the light meal
 *  protein         — paneer, egg, soya, chicken or fish somewhere in the day (diet permitting)
 *  stuffed_paratha — aloo, gobhi or sattu paratha for the light meal (breakfast if no dinner)
 *  fun             — noodles, dosa, pav bhaji, fried rice for the light meal
 *  special         — the weekend's big meal: rajma-chawal, chole-puri, saag with makki roti, biryani
 */
export type Theme = 'dal' | 'one_pot' | 'protein' | 'stuffed_paratha' | 'fun' | 'special';

/** Lunch and dinner are linked (rice cap, one main cooking session), so a Day is planned as a unit. */
export interface Day {
  date: string;                                  // IST calendar date, YYYY-MM-DD
  meals: Partial<Record<MealSlot, Meal>>;        // exactly the household's planned slots
  theme?: Theme;                                 // the theme this day was planned under, if any
}

export interface Week {
  week_of: string;                               // its first day, IST, YYYY-MM-DD: the app plans from Monday, but any weekday works
  days: Day[];                                   // 7, from week_of
}

/**
 * veg    — pure-veg in the Indian sense: no meat, no fish, no egg. No veg-days option.
 * egg    — veg + egg. No meat or fish.
 * nonveg — everything.
 */
export type Diet = 'veg' | 'egg' | 'nonveg';

export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

/** Onboarding hint: adult man large, adult woman medium, child small. */
export type PortionSize = 'large' | 'medium' | 'small';

export type IndianState =
  | 'andhra-pradesh' | 'arunachal-pradesh' | 'assam' | 'bihar' | 'chhattisgarh' | 'delhi' | 'goa' | 'gujarat'
  | 'haryana' | 'himachal-pradesh' | 'jammu-kashmir' | 'jharkhand' | 'karnataka' | 'kerala' | 'madhya-pradesh'
  | 'maharashtra' | 'manipur' | 'meghalaya' | 'mizoram' | 'nagaland' | 'odisha' | 'punjab' | 'rajasthan'
  | 'sikkim' | 'tamil-nadu' | 'telangana' | 'tripura' | 'uttar-pradesh' | 'uttarakhand' | 'west-bengal';

/** The regions a household's dishes come from. Empty = no preference = all. Pan-India dishes are always in. */
export type Cuisine = 'north' | 'south' | 'east' | 'west';

/**
 * Cereal regime. Derived from cuisines unless overridden:
 * rice_led — rice at lunch and dinner is normal; no daily rice cap.
 * wheat_led — roti-dominant; rice capped at one meal a day and weighted down heavily.
 * mixed — both through the week; rice capped at one meal a day.
 */
export type FoodRegion = 'rice_led' | 'wheat_led' | 'mixed';

/**
 * Veg days apply only to egg and nonveg households. On a veg day both meat AND egg are excluded:
 * Indian fasting days typically avoid both. A veg household cannot carry veg_days at all.
 */
export type HouseholdDiet =
  | { diet: 'veg'; veg_days?: never }
  | { diet: 'egg' | 'nonveg'; veg_days?: Weekday[] };

export type Household = HouseholdDiet & {
  id: string;
  wa_number: string;
  cook_wa_number?: string;
  /** One entry per person. Household size is members.length; quantities scale by portion size. */
  members: PortionSize[];
  slots: MealSlot[];                             // which meals to plan; non-empty, chosen once at setup
  /** Collected per person (how people think about it); all maths runs on × members. */
  budget_per_person_weekly_paise: number;
  cuisines: Cuisine[];                           // [] = no preference
  /**
   * Kitchens to favour within those regions (Punjabi within North). A weighting, never a filter: one
   * kitchen alone is too few dishes for a week under the variety caps. Unset = the whole region equally.
   */
  kitchens?: Kitchen[];
  /** Not asked at onboarding; derived from home_state, else cuisines, unless set. */
  food_region?: FoodRegion;
  /**
   * Home state (where the household's food comes from, not the city they live in). Not asked at
   * onboarding (see onboarding.ts), so normally unset. When set, it decides the cereal regime, the
   * non-veg frequency and the strict dal rule; otherwise they fall back to cuisines.
   */
  home_state?: IndianState;
  /** Overrides DEFAULT_THEMES per weekday; null switches a day's theme off. */
  themes?: Partial<Record<Weekday, Theme | null>>;
  /** The weekly no-plan sitting (the light meal of this day). Default 'sun'; null for none. */
  leftovers_day?: Weekday | null;
};

/**
 * Default themed week. Configurable per household and overridable per plan. One-pot night is
 * Wednesday, not Tuesday: dal-chawal (Monday) and the one-pots (khichdi, tehri, pulao) are both rice,
 * and back-to-back rice days followed by five roti days is not how the week should feel.
 */
export const DEFAULT_THEMES: Readonly<Record<Weekday, Theme | null>> = {
  mon: 'dal', tue: 'protein', wed: 'one_pot', thu: 'stuffed_paratha', fri: 'fun', sat: 'special', sun: 'special',
};
export const DEFAULT_LEFTOVERS_DAY: Weekday = 'sun';

/** The dataset as core needs it. Pass the seed data or a test fixture; core never imports seed data. */
export interface Catalogue {
  dishes: ReadonlyMap<string, Dish>;
  bases: ReadonlyMap<string, Base>;
  ingredients: ReadonlyMap<string, Ingredient>;
  prices: ReadonlyMap<string, PriceSeed>;
  accompaniments: ReadonlyMap<string, Accompaniment>;
}

export function buildCatalogue(
  dishes: readonly Dish[],
  bases: readonly Base[],
  ingredients: readonly Ingredient[] = [],
  prices: readonly PriceSeed[] = [],
  accompaniments: readonly Accompaniment[] = [],
): Catalogue {
  return {
    accompaniments: new Map(accompaniments.map((a) => [a.id, a])),
    dishes: new Map(dishes.map((d) => [d.id, d])),
    bases: new Map(bases.map((b) => [b.id, b])),
    ingredients: new Map(ingredients.map((i) => [i.id, i])),
    prices: new Map(prices.map((p) => [p.ingredient_id, p])),
  };
}

const DIET_RANK: Record<DishType, number> = { veg: 0, egg: 1, nonveg: 2 };
export const dietAllows = (diet: Diet, dish: DishType): boolean => DIET_RANK[dish] <= DIET_RANK[diet];

const WEEKDAYS: readonly Weekday[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
export const ALL_WEEKDAYS: readonly Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

/** Weekday of an IST calendar date (YYYY-MM-DD). Pure calendar arithmetic; no timezone involved. */
export const weekdayOf = (isoDate: string): Weekday => WEEKDAYS[new Date(`${isoDate}T00:00:00Z`).getUTCDay()]!;

/** The diet that actually applies on a date: a veg day narrows egg/nonveg households to veg. */
export function effectiveDiet(h: HouseholdDiet, isoDate: string): Diet {
  if (h.diet === 'veg') return 'veg';
  return h.veg_days?.includes(weekdayOf(isoDate)) ? 'veg' : h.diet;
}

/** Which dish regions a cuisine choice admits. East covers Bengal, Odisha, Bihar and the North-East. */
export const CUISINE_REGIONS: Record<Cuisine, readonly Region[]> = {
  north: ['north'],
  south: ['south'],
  east: ['east', 'northeast'],
  west: ['west'],
};

import type { Base, Dish, DishType, Ingredient, MealSlot, PriceSeed, Region } from '@mealapp/data';

export type { MealSlot };

/**
 * One dish plus at most one base, for every person in the household.
 * The union rules out rice at breakfast and a base on a standalone at compile time; validateDay()
 * re-checks at runtime and adds what types can't see (texture, allowed bases, day-level rice rules).
 */
export type Meal =
  | { shape: 'roti'; slot: MealSlot; base_id: string; dish_id: string }              // dish: dry or gravy
  | { shape: 'rice'; slot: 'lunch' | 'dinner'; base_id: string; dish_id: string }    // dish: gravy only
  | { shape: 'standalone'; slot: MealSlot; dish_id: string };

export type MealShape = Meal['shape'];

/** Lunch and dinner are linked (rice cap, one batch per dish per day), so a Day is planned as a unit. */
export interface Day {
  date: string;                                  // IST calendar date, YYYY-MM-DD
  meals: Partial<Record<MealSlot, Meal>>;        // exactly the household's planned slots
}

export interface Week {
  week_of: string;                               // the Monday, IST, YYYY-MM-DD
  days: Day[];                                   // 7, Monday → Sunday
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

/** Onboarding cuisine choices. Empty selection = no preference = all. Pan-India dishes are always in. */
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
  /** Not asked at onboarding; derived from cuisines unless set. */
  food_region?: FoodRegion;
  /** Home state (where the household's food comes from, not the city they live in). Optional; sets non-veg defaults. */
  home_state?: IndianState;
};

/** The dataset as core needs it. Pass the seed data or a test fixture; core never imports seed data. */
export interface Catalogue {
  dishes: ReadonlyMap<string, Dish>;
  bases: ReadonlyMap<string, Base>;
  ingredients: ReadonlyMap<string, Ingredient>;
  prices: ReadonlyMap<string, PriceSeed>;
}

export function buildCatalogue(
  dishes: readonly Dish[],
  bases: readonly Base[],
  ingredients: readonly Ingredient[] = [],
  prices: readonly PriceSeed[] = [],
): Catalogue {
  return {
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

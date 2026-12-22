import type { Dish, Kitchen } from '@mealapp/data';
import type { Cuisine, Diet, FoodRegion, Household, IndianState, MealSlot, Theme } from './types';
import { ALL_WEEKDAYS, CUISINE_REGIONS } from './types';

const SLOTS: readonly MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];
const THEMES: readonly Theme[] = ['dal', 'one_pot', 'protein', 'stuffed_paratha', 'fun', 'special'];

/** The day's main meal (the thali): lunch when planned, else dinner. */
export const mainSlot = (h: Pick<Household, 'slots'>): 'lunch' | 'dinner' | undefined =>
  h.slots.includes('lunch') ? 'lunch' : h.slots.includes('dinner') ? 'dinner' : undefined;

/** The light meal after the main one: dinner, when lunch is the main meal. */
export const lightSlot = (h: Pick<Household, 'slots'>): 'dinner' | undefined =>
  h.slots.includes('lunch') && h.slots.includes('dinner') ? 'dinner' : undefined;
const CUISINES: readonly Cuisine[] = ['north', 'south', 'east', 'west'];

/** Decision 6: input is per person, every calculation runs on the household total. Integer paise. */
export const householdBudgetWeeklyPaise = (h: Pick<Household, 'members' | 'budget_per_person_weekly_paise'>): number =>
  h.budget_per_person_weekly_paise * h.members.length;

/**
 * Cereal regime by state (HCES 2023-24, rice vs wheat per person per month). Only Punjab, Haryana and
 * Rajasthan are wheat-only (Punjab: 0.70 kg rice vs 6.78 kg wheat). UP is mixed (3.41 vs 5.61), as are
 * Delhi, Bihar, MP and every state not listed here.
 */
const WHEAT_LED_STATES: ReadonlySet<IndianState> = new Set<IndianState>(['punjab', 'haryana', 'rajasthan']);
const RICE_LED_STATES: ReadonlySet<IndianState> = new Set<IndianState>([
  'odisha', 'chhattisgarh', 'telangana', 'andhra-pradesh', 'tamil-nadu', 'kerala', 'assam', 'west-bengal',
  'arunachal-pradesh', 'manipur', 'meghalaya', 'mizoram', 'nagaland', 'sikkim', 'tripura',
]);

export const foodRegionForState = (state: IndianState): FoodRegion =>
  WHEAT_LED_STATES.has(state) ? 'wheat_led' : RICE_LED_STATES.has(state) ? 'rice_led' : 'mixed';

/**
 * The cereal regime a cuisine choice implies when home_state is unknown. South and East (the rice-only
 * states) → rice-led. North is NOT wheat-led: it covers UP, Delhi, Bihar and MP, which are mixed, and
 * only Punjab, Haryana and Rajasthan are wheat-only, which takes home_state to know. Anything else → mixed.
 */
export function foodRegionFor(cuisines: readonly Cuisine[]): FoodRegion {
  if (cuisines.length > 0 && cuisines.every((c) => c === 'south' || c === 'east')) return 'rice_led';
  return 'mixed';
}

/** The household's override, else its home state, else its cuisines. */
export const cerealRegime = (h: Pick<Household, 'cuisines' | 'food_region' | 'home_state'>): FoodRegion =>
  h.food_region ?? (h.home_state ? foodRegionForState(h.home_state) : foodRegionFor(h.cuisines));

/**
 * States where dal is not served with roti at lunch. The rule comes from the founder's own Delhi
 * household and is a Delhi/UP habit. It is about meal composition, not the cereal regime: dal with wheat
 * is a regional signature across most of the country (maa ki dal in Punjab, dal-baati in Rajasthan,
 * dal-bafla in MP, dal-roti beside dal-bhaat in Bihar, Gujarati dal with rotli, varan or amti with poli).
 */
const DAL_RICE_ONLY_AT_LUNCH_STATES: ReadonlySet<IndianState> = new Set<IndianState>(['delhi', 'uttar-pradesh']);

/**
 * No dal at a lunch without rice: Delhi and UP households, and only when the home state says so. A
 * stateless household gets the relaxed rule, North-only included: strict is the minority rule even
 * within the North (Punjab, Haryana, Rajasthan, MP and the hill states are relaxed), and the failures
 * are not symmetric. Strict applied to a Punjabi household all but removes its dal; relaxed applied to
 * a Delhi one puts dal at the occasional roti lunch, unusual rather than wrong. Onboarding still asks
 * for home state, which is how a Delhi or UP household gets the stricter, better-fitting plan.
 */
export const dalNeedsRiceAtLunch = (h: Pick<Household, 'home_state'>): boolean =>
  h.home_state !== undefined && DAL_RICE_ONLY_AT_LUNCH_STATES.has(h.home_state);

/** Rice-consuming meals allowed per day: unlimited when rice-led, one otherwise. */
export const riceCapPerDay = (region: FoodRegion): number => (region === 'rice_led' ? Infinity : 1);

/**
 * Rice meals a week by cereal regime, a weighting target rather than an exclusion, and set from cereal
 * data alone, never from dal mechanics. Wheat-only households (Punjab, Haryana, Rajasthan) still eat rice
 * two or three times a week (rajma-chawal, dal-chawal, a pulao); mixed households three to five;
 * rice-led households have no ceiling and roti is weighted down instead, which is their real diet.
 * Frequencies are reasoned from real household plans; the regimes are HCES.
 */
export const RICE_MEALS_PER_WEEK: Readonly<Record<FoodRegion, { min: number; max: number }>> = {
  wheat_led: { min: 2, max: 3 },
  mixed: { min: 3, max: 5 },
  rice_led: { min: 0, max: Infinity },
};

/**
 * Delhi and UP (the strict dal rule): dal at lunch only on rice, so rice lunches carry the week's dal
 * and the target is raised to 5–6. This is a workaround for the rule, not cereal data: six rice meals
 * at 80 g is ~2.1 kg a month per adult, under UP's measured 3.41 kg but high for Delhi. See CLAUDE.md,
 * open question on Delhi's rice. Every relaxed-rule household takes its regime's target.
 */
export const STRICT_DAL_RICE_MEALS_PER_WEEK = { min: 5, max: 6 } as const;

/** The household's weekly rice target: its regime's, raised only for the strict dal rule. */
export function riceMealsPerWeek(h: Pick<Household, 'cuisines' | 'food_region' | 'home_state'>): { min: number; max: number } {
  const region = cerealRegime(h);
  return dalNeedsRiceAtLunch(h) && region !== 'rice_led' ? STRICT_DAL_RICE_MEALS_PER_WEEK : RICE_MEALS_PER_WEEK[region];
}

// ─── Non-veg frequency by state (research: Pew, NFHS) ─────────────────────────────────────────

/** States where non-veg runs 2–3 sittings a week. Everywhere else defaults to 1. */
const HIGH_NONVEG_STATES: ReadonlySet<IndianState> = new Set<IndianState>([
  'kerala', 'goa', 'assam', 'west-bengal',
  'arunachal-pradesh', 'manipur', 'meghalaya', 'mizoram', 'nagaland', 'sikkim', 'tripura',
]);

/** States whose households default to vegetarian at onboarding. */
const VEG_DEFAULT_STATES: ReadonlySet<IndianState> = new Set<IndianState>(['punjab', 'rajasthan', 'haryana']);

/** Onboarding pre-selection only. The user's own choice always wins. */
export const defaultDietFor = (state: IndianState | undefined): Diet | undefined =>
  state && VEG_DEFAULT_STATES.has(state) ? 'veg' : undefined;

/**
 * Meat/fish sittings per week for a nonveg household (eggs are not counted). From home_state when
 * known. Without it, an East-only cuisine choice (Bengal, Assam, the North-East) reads as high;
 * everything else as 1. Kerala and Goa can only be recognised from home_state.
 */
export function nonvegSittingsPerWeek(h: Pick<Household, 'diet' | 'home_state' | 'cuisines'>): { min: number; max: number } {
  if (h.diet !== 'nonveg') return { min: 0, max: 0 };
  const high = h.home_state
    ? HIGH_NONVEG_STATES.has(h.home_state)
    : h.cuisines.length > 0 && h.cuisines.every((c) => c === 'east');
  return high ? { min: 2, max: 3 } : { min: 1, max: 1 };
}

// ─── Cuisine choice ───────────────────────────────────────────────────────────────────────────

/**
 * What onboarding offers. Broad choices take a whole region; narrow ones take the region's dishes and
 * favour one kitchen, so a Maharashtrian week leans Maharashtrian without running out of dishes.
 */
export type CuisineChoice = 'punjabi' | 'north_indian' | 'south_indian' | 'maharashtrian' | 'gujarati' | 'bengali';

const CHOICES: Readonly<Record<CuisineChoice, { region: Cuisine; kitchens: readonly Kitchen[]; narrow: boolean }>> = {
  north_indian: { region: 'north', kitchens: ['punjabi', 'up'], narrow: false },
  punjabi: { region: 'north', kitchens: ['punjabi'], narrow: true },
  south_indian: { region: 'south', kitchens: ['tamil', 'kerala', 'udupi', 'hyderabadi'], narrow: false },
  maharashtrian: { region: 'west', kitchens: ['maharashtrian'], narrow: true },
  gujarati: { region: 'west', kitchens: ['gujarati'], narrow: true },
  bengali: { region: 'east', kitchens: ['bengali'], narrow: true },
};
export const CUISINE_CHOICES: readonly CuisineChoice[] = ['north_indian', 'punjabi', 'south_indian', 'maharashtrian', 'gujarati', 'bengali'];

/** The regions and favoured kitchens for a set of choices. Nothing chosen = everything. */
export function cuisinesFor(choices: readonly CuisineChoice[]): Pick<Household, 'cuisines' | 'kitchens'> {
  const picked = choices.map((c) => CHOICES[c]);
  const cuisines = CUISINES.filter((c) => picked.some((p) => p.region === c));
  // Only broad choices: every kitchen of those regions is as welcome as the next, so none is favoured.
  if (!picked.some((p) => p.narrow)) return { cuisines };
  return { cuisines, kitchens: [...new Set(picked.flatMap((p) => p.kitchens))] };
}

/**
 * 1 = from a kitchen the household favours, 0 = fits their choice, -1 = another kitchen of a region they
 * chose, -2 = another region (never planned, but offered last in swaps).
 */
export type CuisineFit = -2 | -1 | 0 | 1;
export function cuisineFit(d: Dish, h: Pick<Household, 'cuisines' | 'kitchens'>): CuisineFit {
  if (h.cuisines.length === 0) return 0;
  if (d.kitchen && h.kitchens?.includes(d.kitchen)) return 1;
  if (d.regions.includes('pan_indian')) return 0;
  if (!d.regions.some((r) => h.cuisines.some((c) => CUISINE_REGIONS[c].includes(r)))) return -2;
  return d.kitchen && h.kitchens ? -1 : 0;
}

export type HouseholdViolation =
  | { code: 'no_members' }
  | { code: 'budget_invalid' }
  | { code: 'no_slots' }
  | { code: 'slot_invalid_or_repeated'; slot: string }
  | { code: 'cuisine_invalid_or_repeated'; cuisine: string }
  | { code: 'veg_days_on_veg_household' }
  | { code: 'veg_day_invalid_or_repeated'; day: string }
  | { code: 'theme_invalid'; day: string }
  | { code: 'leftovers_day_invalid'; day: string };

export function validateHousehold(h: Household): HouseholdViolation[] {
  const out: HouseholdViolation[] = [];
  if (h.members.length === 0) out.push({ code: 'no_members' });
  if (!Number.isInteger(h.budget_per_person_weekly_paise) || h.budget_per_person_weekly_paise <= 0) out.push({ code: 'budget_invalid' });
  if (h.slots.length === 0) out.push({ code: 'no_slots' });
  const unique = <T extends string>(xs: readonly T[], allowed: readonly string[], bad: (x: T) => HouseholdViolation) => {
    const seen = new Set<string>();
    for (const x of xs) {
      if (!allowed.includes(x) || seen.has(x)) out.push(bad(x));
      seen.add(x);
    }
  };
  unique(h.slots, SLOTS, (slot) => ({ code: 'slot_invalid_or_repeated', slot }));
  unique(h.cuisines, CUISINES, (cuisine) => ({ code: 'cuisine_invalid_or_repeated', cuisine }));
  // veg_days is typed `never` for veg households, but data from the bot/DB arrives untyped.
  const vegDays: readonly string[] = (h as { veg_days?: readonly string[] }).veg_days ?? [];
  if (h.diet === 'veg' && vegDays.length > 0) out.push({ code: 'veg_days_on_veg_household' });
  unique(vegDays, ALL_WEEKDAYS, (day) => ({ code: 'veg_day_invalid_or_repeated', day }));
  for (const [day, theme] of Object.entries(h.themes ?? {}))
    if (!ALL_WEEKDAYS.includes(day as never) || (theme !== null && !THEMES.includes(theme as Theme))) out.push({ code: 'theme_invalid', day });
  if (h.leftovers_day != null && !ALL_WEEKDAYS.includes(h.leftovers_day)) out.push({ code: 'leftovers_day_invalid', day: h.leftovers_day });
  return out;
}

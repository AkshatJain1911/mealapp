import type { Cuisine, Diet, FoodRegion, Household, IndianState, MealSlot, Theme } from './types';
import { ALL_WEEKDAYS } from './types';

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
 * Cuisine sets the cereal regime by default. South (and Bengal/East, which the research puts in the
 * rice-only states) → rice-led; North → wheat-led; West, any mix, or no preference → mixed.
 */
export function foodRegionFor(cuisines: readonly Cuisine[]): FoodRegion {
  if (cuisines.length === 0) return 'mixed';
  if (cuisines.every((c) => c === 'south' || c === 'east')) return 'rice_led';
  if (cuisines.every((c) => c === 'north')) return 'wheat_led';
  return 'mixed';
}

export const cerealRegime = (h: Pick<Household, 'cuisines' | 'food_region'>): FoodRegion => h.food_region ?? foodRegionFor(h.cuisines);

/** Rice-consuming meals allowed per day: unlimited when rice-led, one otherwise. */
export const riceCapPerDay = (region: FoodRegion): number => (region === 'rice_led' ? Infinity : 1);

/**
 * Rice meals a week, a weighting target rather than an exclusion: even wheat-led households eat rice
 * two or three times a week (rajma-chawal, dal-chawal, a pulao). Reasoned from real household plans,
 * not measured. Rice-led households have no target; roti is weighted down there instead.
 */
export const RICE_MEALS_PER_WEEK: Readonly<Record<FoodRegion, { min: number; max: number }>> = {
  wheat_led: { min: 2, max: 3 },
  mixed: { min: 3, max: 5 },
  rice_led: { min: 0, max: Infinity },
};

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

import type { Cuisine, Diet, FoodRegion, Household, IndianState, MealSlot } from './types';
import { ALL_WEEKDAYS } from './types';

const SLOTS: readonly MealSlot[] = ['breakfast', 'lunch', 'dinner'];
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
  | { code: 'veg_day_invalid_or_repeated'; day: string };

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
  return out;
}

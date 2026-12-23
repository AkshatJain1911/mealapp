/**
 * PLACEHOLDER: what a household usually pays to order dinner in, by city type and household size.
 * Guessed LOW on purpose: an inflated "you saved" figure is the fastest way to lose trust, and
 * CLAUDE.md's money claim is "cheaper than ordering in", which must stay true. Replace with measured
 * delivery spend (order history, or a survey) before showing these numbers as facts.
 *
 * A delivered meal is ₹200–400 per person (CLAUDE.md, decision 4); these sit at the bottom of that,
 * with a discount per extra person for shared dishes.
 */
export type CityType = 'metro' | 'tier1' | 'other';

/** Every household is tier-1 for now: onboarding doesn't ask for a city yet. */
export const CITY_TYPE: CityType = 'tier1';

/** Paise for one dinner ordered in, for 1–4 people; past 4, `per_extra` per person. PLACEHOLDER. */
export const ORDERING_PRICE: Readonly<Record<CityType, { by_size: readonly [number, number, number, number]; per_extra: number }>> = {
  metro: { by_size: [22000, 40000, 56000, 72000], per_extra: 15000 },
  tier1: { by_size: [20000, 36000, 50000, 64000], per_extra: 13000 },
  other: { by_size: [16000, 29000, 40000, 51000], per_extra: 10000 },
};

/**
 * PLACEHOLDER: a home dinner's grocery cost per person, used only for "Your first home dinner saves
 * about ₹X" when there is no dinner in the plan to price (CLAUDE.md: a cooked meal is ₹60–100).
 * Guessed at the top of that range, so the estimate stays low.
 */
export const HOME_DINNER_PER_PERSON_PAISE = 10000;

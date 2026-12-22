// Onboarding questions as data: which to ask and in what order. Framework-free: the web app and the
// WhatsApp bot both drive it. Prompts are i18n keys; copy lives with each surface.
//
// Home state is not asked. The planner still honours it if it is ever set; without it the cereal regime
// and non-veg frequency come from the cuisine choice (see household.ts).
import { cuisinesFor, type CuisineChoice } from './household';
import type { Diet, Household, MealSlot, PortionSize, Weekday } from './types';

/**
 * What the household wants help with; any number of them. Collected so the app can lead with what matters
 * to them. Nothing in the planner reads it yet.
 */
export type Goal = 'budget' | 'order_less' | 'decide' | 'cook' | 'groceries';
export const GOALS: readonly Goal[] = ['budget', 'order_less', 'decide', 'cook', 'groceries'];

export type OnboardingStepId = 'goals' | 'members' | 'budget' | 'diet' | 'cuisines' | 'slots';

/** What onboarding has collected so far. `undefined` = not asked yet. */
export interface OnboardingDraft {
  /** Empty = skipped. */
  goals?: Goal[];
  members?: PortionSize[];
  budget_per_person_weekly_paise?: number;
  diet?: Diet;
  /** Part of the diet question, for egg and nonveg only: days with no meat, fish or egg. */
  veg_days?: Weekday[];
  /** Empty or not answered = a bit of everything. Optional, so a household set up before it was asked stays set up. */
  cuisines?: CuisineChoice[];
  slots?: MealSlot[];
}

/** Every question, in the order it is asked. */
export const ONBOARDING_ORDER: readonly OnboardingStepId[] = ['goals', 'members', 'budget', 'diet', 'cuisines', 'slots'];

const isAnswered = (d: OnboardingDraft, step: OnboardingStepId): boolean =>
  step === 'cuisines' || (step === 'budget' ? d.budget_per_person_weekly_paise : d[step]) !== undefined;

/** The first unanswered question; null when onboarding is complete. */
export const nextOnboardingStep = (d: OnboardingDraft): OnboardingStepId | null =>
  ONBOARDING_ORDER.find((s) => !isAnswered(d, s)) ?? null;

/** The question after `step`, answered or not (for surfaces that can go back). null = finished. */
export const stepAfter = (step: OnboardingStepId): OnboardingStepId | null =>
  ONBOARDING_ORDER[ONBOARDING_ORDER.indexOf(step) + 1] ?? null;

/** The question before `step`; null on the first. */
export const stepBefore = (step: OnboardingStepId): OnboardingStepId | null =>
  ONBOARDING_ORDER[ONBOARDING_ORDER.indexOf(step) - 1] ?? null;

/** Whether `step` can be shown: everything before it is answered. */
export function canVisitStep(d: OnboardingDraft, step: OnboardingStepId): boolean {
  const next = nextOnboardingStep(d);
  return next === null || ONBOARDING_ORDER.indexOf(step) <= ONBOARDING_ORDER.indexOf(next);
}

/** The household to plan for; null until every question is answered. */
export function householdFromDraft(d: OnboardingDraft, who: Pick<Household, 'id' | 'wa_number'>): Household | null {
  const { members, budget_per_person_weekly_paise, diet, slots } = d;
  if (nextOnboardingStep(d) !== null || !members || budget_per_person_weekly_paise === undefined || !diet || !slots) return null;
  const base = { ...who, members, slots, budget_per_person_weekly_paise, ...cuisinesFor(d.cuisines ?? []) };
  return diet === 'veg' ? { ...base, diet } : { ...base, diet, veg_days: d.veg_days ?? [] };
}

/** i18n keys for each step. */
export const ONBOARDING_PROMPT_KEY: Readonly<Record<OnboardingStepId, string>> = {
  goals: 'onboarding.goals',
  members: 'onboarding.members',
  budget: 'onboarding.budget',
  diet: 'onboarding.diet',
  cuisines: 'onboarding.cuisines',
  slots: 'onboarding.slots',
};

/** Where the household's cereal regime came from, so the app can say why ("from your cuisine choice"). */
export const regimeSource = (h: Pick<Household, 'food_region' | 'home_state'>): 'override' | 'home_state' | 'cuisines' =>
  h.food_region ? 'override' : h.home_state ? 'home_state' : 'cuisines';

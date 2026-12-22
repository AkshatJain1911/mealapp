// Onboarding questions as data: which to ask and in what order. Framework-free: the web app and the
// WhatsApp bot both drive it. Prompts are i18n keys; copy lives with each surface.
//
// Home state is not asked. The planner still honours Household.home_state if it is ever set; without it
// the cereal regime and non-veg frequency come from the cuisine choice (see household.ts).
import type { Cuisine, Diet, Household, MealSlot, PortionSize } from './types';

export type OnboardingStepId = 'members' | 'budget' | 'diet' | 'cuisines' | 'slots';

/** What onboarding has collected so far. `undefined` = not asked yet. */
export interface OnboardingDraft {
  members?: PortionSize[];
  budget_per_person_weekly_paise?: number;
  diet?: Diet;
  cuisines?: Cuisine[];
  slots?: MealSlot[];
}

/** Every question, in the order it is asked. */
export const ONBOARDING_ORDER: readonly OnboardingStepId[] = ['members', 'budget', 'diet', 'cuisines', 'slots'];

const isAnswered = (d: OnboardingDraft, step: OnboardingStepId): boolean =>
  (step === 'budget' ? d.budget_per_person_weekly_paise : d[step]) !== undefined;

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

/** i18n keys for each step. */
export const ONBOARDING_PROMPT_KEY: Readonly<Record<OnboardingStepId, string>> = {
  members: 'onboarding.members',
  budget: 'onboarding.budget',
  diet: 'onboarding.diet',
  cuisines: 'onboarding.cuisines',
  slots: 'onboarding.slots',
};

/** Where the household's cereal regime came from, so the app can say why ("from your cuisine choice"). */
export const regimeSource = (h: Pick<Household, 'food_region' | 'home_state'>): 'override' | 'home_state' | 'cuisines' =>
  h.food_region ? 'override' : h.home_state ? 'home_state' : 'cuisines';

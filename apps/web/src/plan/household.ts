import { householdFromDraft, type Household } from '@mealapp/core';
import { loadDraft } from '@/app/onboarding/draft-store';
import { MOCK_HOUSEHOLD } from './mock-data';

/** There is no account yet, so the household on this phone has no id or WhatsApp number. */
export const LOCAL = { id: 'local', wa_number: '' } as const;

/**
 * The household the onboarding answers describe. Before they are all in (a dev shortcut, a test, a
 * storage failure) it is the design's household: 3 people, veg, ₹1,800 a head. PLACEHOLDER, not a
 * real household; no screen a finished setup reaches depends on it.
 */
export function currentHousehold(): Household {
  if (typeof window === 'undefined') return { ...MOCK_HOUSEHOLD, ...LOCAL };
  return householdFromDraft(loadDraft(), LOCAL) ?? { ...MOCK_HOUSEHOLD, ...LOCAL };
}

/** Same answers: a saved plan was made for this household. */
export const sameHousehold = (a: Household, b: Household): boolean => JSON.stringify(a) === JSON.stringify(b);

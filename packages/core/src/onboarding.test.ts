import { describe, expect, it } from 'vitest';
import {
  ONBOARDING_ORDER, canVisitStep, nextOnboardingStep, regimeSource, stepAfter, stepBefore, type OnboardingDraft,
} from './onboarding';
import { cerealRegime } from './household';

const upToBudget: OnboardingDraft = { members: ['large', 'medium', 'small'], budget_per_person_weekly_paise: 1750_00 };
const complete: OnboardingDraft = { ...upToBudget, diet: 'veg', cuisines: [], slots: ['lunch', 'dinner'] };

describe('onboarding', () => {
  it('asks five questions in order, and never the home state', () => {
    expect(ONBOARDING_ORDER).toEqual(['members', 'budget', 'diet', 'cuisines', 'slots']);
    expect(nextOnboardingStep({})).toBe('members');
    expect(nextOnboardingStep(upToBudget)).toBe('diet');
    expect(nextOnboardingStep({ ...upToBudget, diet: 'veg', cuisines: ['north'] })).toBe('slots');
  });

  it('counts "no preference" (an empty cuisine list) as an answer', () => {
    expect(nextOnboardingStep(complete)).toBeNull();
  });

  it('steps forward and back', () => {
    expect(stepBefore('members')).toBeNull();
    expect(stepAfter('budget')).toBe('diet');
    expect(stepBefore('diet')).toBe('budget');
    expect(stepAfter('slots')).toBeNull();
  });

  it('only shows a question once everything before it is answered', () => {
    expect(canVisitStep({}, 'budget')).toBe(false);
    expect(canVisitStep(upToBudget, 'members')).toBe(true);
    expect(canVisitStep(upToBudget, 'diet')).toBe(true);
    expect(canVisitStep(upToBudget, 'cuisines')).toBe(false);
    expect(canVisitStep(complete, 'slots')).toBe(true);
  });

  it('takes the cereal regime from the cuisine choice', () => {
    expect(cerealRegime({ cuisines: ['north'] })).toBe('mixed');
    expect(cerealRegime({ cuisines: ['south'] })).toBe('rice_led');
    expect(regimeSource({})).toBe('cuisines');
    expect(regimeSource({ home_state: 'punjab' })).toBe('home_state');
  });
});

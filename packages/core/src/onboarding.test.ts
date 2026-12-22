import { describe, expect, it } from 'vitest';
import {
  ONBOARDING_ORDER, canVisitStep, nextOnboardingStep, regimeSource, stepAfter, stepBefore, type OnboardingDraft,
} from './onboarding';
import { cerealRegime } from './household';

const upToBudget: OnboardingDraft = { goals: ['budget'], members: ['large', 'medium', 'small'], budget_per_person_weekly_paise: 1750_00 };
const complete: OnboardingDraft = { ...upToBudget, diet: 'veg', slots: ['lunch', 'dinner'] };

describe('onboarding', () => {
  it('asks five questions in order, never the home state or cuisines', () => {
    expect(ONBOARDING_ORDER).toEqual(['goals', 'members', 'budget', 'diet', 'slots']);
    expect(nextOnboardingStep({})).toBe('goals');
    expect(nextOnboardingStep(upToBudget)).toBe('diet');
    expect(nextOnboardingStep({ ...upToBudget, diet: 'veg' })).toBe('slots');
  });

  it('is finished once all are answered; skipped goals count', () => {
    expect(nextOnboardingStep({ ...complete, goals: [] })).toBeNull();
    expect(nextOnboardingStep(complete)).toBeNull();
  });

  it('steps forward and back', () => {
    expect(stepBefore('goals')).toBeNull();
    expect(stepAfter('budget')).toBe('diet');
    expect(stepBefore('diet')).toBe('budget');
    expect(stepAfter('slots')).toBeNull();
  });

  it('only shows a question once everything before it is answered', () => {
    expect(canVisitStep({}, 'budget')).toBe(false);
    expect(canVisitStep(upToBudget, 'members')).toBe(true);
    expect(canVisitStep(upToBudget, 'diet')).toBe(true);
    expect(canVisitStep(upToBudget, 'slots')).toBe(false);
    expect(canVisitStep(complete, 'slots')).toBe(true);
  });

  it('plans an onboarded household (no cuisines, no home state) as mixed rice and wheat', () => {
    expect(cerealRegime({ cuisines: [] })).toBe('mixed');
    expect(cerealRegime({ cuisines: ['north'] })).toBe('mixed');
    expect(cerealRegime({ cuisines: ['south'] })).toBe('rice_led');
    expect(regimeSource({})).toBe('cuisines');
    expect(regimeSource({ home_state: 'punjab' })).toBe('home_state');
  });
});

import { describe, expect, it } from 'vitest';
import {
  answerHomeState, answerWheatCheck, canVisitStep, dietPreselection, nextOnboardingStep, stepAfter, stepBefore, parseHomeState, regimeSource, type OnboardingDraft,
} from './onboarding';
import { cerealRegime } from './household';

const upToState: OnboardingDraft = { members: ['large', 'medium', 'small'], budget_per_person_weekly_paise: 1750_00 };

describe('home state at onboarding', () => {
  it('is its own question, asked after the budget and before diet', () => {
    expect(nextOnboardingStep({})).toBe('members');
    expect(nextOnboardingStep(upToState)).toBe('home_state');
    expect(nextOnboardingStep(answerHomeState(upToState, parseHomeState('Punjab')))).toBe('diet');
    expect(nextOnboardingStep(answerHomeState(upToState, { kind: 'skip' }))).toBe('diet');
  });

  it('pre-selects vegetarian for Punjab, Haryana and Rajasthan, and nothing elsewhere', () => {
    expect(dietPreselection(answerHomeState(upToState, parseHomeState('punjab')))).toBe('veg');
    expect(dietPreselection(answerHomeState(upToState, parseHomeState('Kerala')))).toBeUndefined();
    expect(dietPreselection(answerHomeState(upToState, { kind: 'skip' }))).toBeUndefined();
  });

  it('reads names, short forms, old names, Devanagari and filler; never a city', () => {
    expect(parseHomeState('UP')).toEqual({ kind: 'state', state: 'uttar-pradesh' });
    expect(parseHomeState('hum UP se hain')).toEqual({ kind: 'state', state: 'uttar-pradesh' });
    expect(parseHomeState('Orissa')).toEqual({ kind: 'state', state: 'odisha' });
    expect(parseHomeState('West Bengal!')).toEqual({ kind: 'state', state: 'west-bengal' });
    expect(parseHomeState('पंजाब')).toEqual({ kind: 'state', state: 'punjab' });
    expect(parseHomeState('tamil nadu')).toEqual({ kind: 'state', state: 'tamil-nadu' });
    expect(parseHomeState('baad mein')).toEqual({ kind: 'skip' });
    expect(parseHomeState('Skip')).toEqual({ kind: 'skip' });
    expect(parseHomeState('Bangalore')).toEqual({ kind: 'unrecognised' });
    // Unrecognised leaves the question open, to be re-asked.
    expect(nextOnboardingStep(answerHomeState(upToState, parseHomeState('Bangalore')))).toBe('home_state');
  });

  it('a Punjabi household that answers is wheat-led; one that skips falls back to its cuisines', () => {
    const answered = answerHomeState(upToState, parseHomeState('Punjab'));
    expect(cerealRegime({ cuisines: ['north'], ...(answered.home_state ? { home_state: answered.home_state } : {}) })).toBe('wheat_led');
    const skipped = answerHomeState(upToState, { kind: 'skip' });
    expect(skipped.home_state).toBeUndefined();
    expect(cerealRegime({ cuisines: ['north'] })).toBe('mixed');
    expect(cerealRegime({ cuisines: ['south'] })).toBe('rice_led');
    expect(regimeSource({ home_state: 'punjab' })).toBe('home_state');
    expect(regimeSource({})).toBe('cuisines');
  });

  it('after a skip, asks North and West households once whether they are from Punjab, Haryana or Rajasthan', () => {
    const skipped: OnboardingDraft = { ...answerHomeState(upToState, { kind: 'skip' }), diet: 'veg' };
    expect(nextOnboardingStep({ ...skipped, cuisines: ['north'] })).toBe('home_state_wheat_check');
    expect(nextOnboardingStep({ ...skipped, cuisines: [] })).toBe('home_state_wheat_check');
    expect(nextOnboardingStep({ ...skipped, cuisines: ['south'] })).toBe('slots');

    const yes = answerWheatCheck({ ...skipped, cuisines: ['north'] }, parseHomeState('Haryana'));
    expect(yes.home_state).toBe('haryana');
    expect(nextOnboardingStep(yes)).toBe('slots');
    const none = answerWheatCheck({ ...skipped, cuisines: ['north'] }, parseHomeState('none of these'));
    expect(none.home_state).toBeUndefined();
    expect(nextOnboardingStep(none)).toBe('slots');
    // Only the three wheat-only states are taken from the check.
    expect(answerWheatCheck({ ...skipped, cuisines: ['north'] }, parseHomeState('Bihar')).home_state).toBeUndefined();
    // Never asked when the state was given.
    expect(nextOnboardingStep({ ...answerHomeState(upToState, parseHomeState('UP')), diet: 'veg', cuisines: ['north'] })).toBe('slots');
  });
});

describe('moving between questions', () => {
  const skippedNorth: OnboardingDraft = { ...answerHomeState(upToState, { kind: 'skip' }), diet: 'veg', cuisines: ['north'] };

  it('steps forward and back through the asked order', () => {
    expect(stepBefore({}, 'members')).toBeNull();
    expect(stepAfter(upToState, 'members')).toBe('budget');
    expect(stepBefore(upToState, 'home_state')).toBe('budget');
    expect(stepAfter({ ...skippedNorth, home_state: 'bihar' }, 'cuisines')).toBe('slots');
    expect(stepAfter(skippedNorth, 'slots')).toBeNull();
  });

  it('includes the wheat check only when it applies, and can step back to it once answered', () => {
    expect(stepAfter(skippedNorth, 'cuisines')).toBe('home_state_wheat_check');
    const none = answerWheatCheck(skippedNorth, { kind: 'skip' });
    expect(nextOnboardingStep(none)).toBe('slots');
    expect(stepBefore(none, 'slots')).toBe('home_state_wheat_check');
    expect(stepBefore({ ...none, cuisines: ['south'] }, 'slots')).toBe('cuisines');
  });

  it('only shows a question once everything before it is answered', () => {
    expect(canVisitStep({}, 'budget')).toBe(false);
    expect(canVisitStep(upToState, 'members')).toBe(true);
    expect(canVisitStep(upToState, 'home_state')).toBe(true);
    expect(canVisitStep(upToState, 'diet')).toBe(false);
    expect(canVisitStep({ ...skippedNorth, cuisines: ['south'] }, 'home_state_wheat_check')).toBe(false);
  });

  it('skipping on a second visit withdraws the earlier home state', () => {
    const d = answerHomeState(answerHomeState(upToState, parseHomeState('Punjab')), { kind: 'skip' });
    expect(d.home_state).toBeUndefined();
    expect(d.home_state_skipped).toBe(true);
  });
});

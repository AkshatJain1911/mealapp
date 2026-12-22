import { describe, expect, it } from 'vitest';
import { accompaniments, bases, dishes, ingredients, priceSeeds } from '@mealapp/data';
import {
  ONBOARDING_ORDER, canVisitStep, householdFromDraft, nextOnboardingStep, regimeSource, stepAfter, stepBefore, type OnboardingDraft,
} from './onboarding';
import { cerealRegime, validateHousehold } from './household';
import { planWeek } from './planner';
import { ALL_WEEKDAYS, buildCatalogue, mealDishIds, weekdayOf, type Weekday } from './types';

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

  it('makes a valid household once complete, and never gives a veg one veg days', () => {
    const who = { id: 'h', wa_number: '+91' };
    expect(householdFromDraft(upToBudget, who)).toBeNull();
    const nonveg = householdFromDraft({ ...complete, diet: 'nonveg', veg_days: ['tue'] }, who)!;
    expect(nonveg.veg_days).toEqual(['tue']);
    expect(validateHousehold(nonveg)).toEqual([]);
    const veg = householdFromDraft({ ...complete, diet: 'veg', veg_days: ['tue'] }, who)!;
    expect(veg).not.toHaveProperty('veg_days');
    expect(validateHousehold(veg)).toEqual([]);
  });

  it.each<['egg' | 'nonveg', Weekday[]]>([
    ['nonveg', ['tue', 'thu', 'sat']],
    ['nonveg', ['mon', 'tue', 'wed', 'thu', 'fri', 'sat']],
    ['egg', ['tue', 'sat']],
  ])('keeps meat, fish and egg off the chosen veg days (%s, veg on %j)', (diet, veg_days) => {
    const cat = buildCatalogue(dishes, bases, ingredients, priceSeeds, accompaniments);
    const h = householdFromDraft({ ...complete, slots: ['breakfast', 'lunch', 'dinner'], diet, veg_days }, { id: 'h', wa_number: '+91' })!;
    let other = 0;
    for (let seed = 1; seed <= 5; seed++) {
      for (const day of planWeek(h, cat, { week_of: '2026-12-28', seed }).week.days) {
        const types = Object.values(day.meals).flatMap((m) => mealDishIds(m)).map((id) => cat.dishes.get(id)!.type);
        if (veg_days.includes(weekdayOf(day.date))) expect(types.every((x) => x === 'veg')).toBe(true);
        else other += types.filter((x) => x !== 'veg').length;
      }
    }
    expect(other).toBeGreaterThan(0);
  });

  // A week in which their one day has no meat would ignore the answer.
  it.each(ALL_WEEKDAYS)('plans non-veg for a household that eats it only on %s', (only) => {
    const cat = buildCatalogue(dishes, bases, ingredients, priceSeeds, accompaniments);
    const h = householdFromDraft({ ...complete, slots: ['breakfast', 'lunch', 'dinner'], diet: 'nonveg', veg_days: ALL_WEEKDAYS.filter((d) => d !== only) }, { id: 'h', wa_number: '+91' })!;
    for (const seed of [1, 2, 3]) {
      const day = planWeek(h, cat, { week_of: '2026-12-28', seed }).week.days.find((d) => weekdayOf(d.date) === only)!;
      expect(Object.values(day.meals).flatMap((m) => mealDishIds(m)).some((id) => cat.dishes.get(id)!.type === 'nonveg')).toBe(true);
    }
  });

  it('plans an onboarded household (no cuisines, no home state) as mixed rice and wheat', () => {
    expect(cerealRegime({ cuisines: [] })).toBe('mixed');
    expect(cerealRegime({ cuisines: ['north'] })).toBe('mixed');
    expect(cerealRegime({ cuisines: ['south'] })).toBe('rice_led');
    expect(regimeSource({})).toBe('cuisines');
    expect(regimeSource({ home_state: 'punjab' })).toBe('home_state');
  });
});

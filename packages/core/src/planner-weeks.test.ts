import { describe, expect, it } from 'vitest';
import { accompaniments, bases, dishes, ingredients, priceSeeds } from '@mealapp/data';
import { DEFAULT_THEMES, buildCatalogue, mealDishIds, weekdayOf, type Day, type Household, type Meal } from './types';
import { planWeek } from './planner';
import { validateWeek } from './validate';

const cat = buildCatalogue(dishes, bases, ingredients, priceSeeds, accompaniments);
const dishIdsOf = (d: Day) => (Object.values(d.meals) as Meal[]).flatMap(mealDishIds);
const dish = (id: string) => cat.dishes.get(id)!;

const northVeg: Household = {
  id: 'h', wa_number: '+91', members: ['large', 'medium', 'small'], budget_per_person_weekly_paise: 1800_00,
  diet: 'veg', cuisines: ['north'], slots: ['breakfast', 'lunch', 'dinner'],
};

/** The app plans Monday to Sunday, but the planner takes any first day, so every rule has to hold whatever the weekday. */
describe('weeks that start on any day', () => {
  const STARTS = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'];
  const nonveg: Household = { ...northVeg, diet: 'nonveg', cuisines: [] };

  it.each(STARTS)('plans a valid week from %s, themes on their weekdays', (start) => {
    for (const h of [northVeg, nonveg, { ...nonveg, cuisines: ['south'] } satisfies Household]) {
      const r = planWeek(h, cat, { week_of: start });
      expect(validateWeek(r.week, h, cat)).toEqual([]);
      for (const d of r.week.days) if (d.theme) expect(d.theme).toBe(DEFAULT_THEMES[weekdayOf(d.date)]);
    }
  });

  it.each(STARTS)('gives a household that eats meat only on Saturday its chicken, in a week from %s', (start) => {
    const satOnly: Household = { ...nonveg, veg_days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sun'] };
    const sat = planWeek(satOnly, cat, { week_of: start }).week.days.find((d) => weekdayOf(d.date) === 'sat')!;
    expect(dishIdsOf(sat).some((id) => dish(id).type === 'nonveg')).toBe(true);
  });

  it.each(STARTS)('keeps meat and paneer for the days that cook when the household eats out on Sunday, from %s', (start) => {
    const only = (d: Day) => dishIdsOf(d).filter((id) => dish(id).type === 'nonveg' || dish(id).ingredients.some((x) => x.ingredient_id === 'paneer'));
    for (const h of [northVeg, nonveg]) {
      const r = planWeek(h, cat, { week_of: start, away_days: ['sun'] });
      expect(validateWeek(r.week, h, cat)).toEqual([]);
      const sun = r.week.days.find((d) => weekdayOf(d.date) === 'sun')!;
      expect(Object.keys(sun.meals)).toHaveLength(h.slots.length);
      expect(only(sun)).toEqual([]);
      expect(r.week.days.flatMap(only).length, h.diet).toBeGreaterThan(0);
    }
  });
});

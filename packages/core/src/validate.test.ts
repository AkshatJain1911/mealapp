import { describe, expect, it } from 'vitest';
import { bases, dishes } from '@mealapp/data';
import { buildCatalogue, effectiveDiet, weekdayOf, type Day, type Household, type Meal, type Week } from './types';
import { householdBudgetWeeklyPaise, validateHousehold } from './household';
import { validateDay, validateWeek, type DayViolation } from './validate';

const cat = buildCatalogue(dishes, bases);

const common = {
  id: 'h1', wa_number: '+910000000000', members: ['large', 'medium', 'medium'] as Household['members'],
  slots: ['breakfast', 'lunch', 'dinner'] as Household['slots'], budget_per_person_weekly_paise: 175_000,
  cuisines: [] as Household['cuisines'],
};
const household: Household = { ...common, diet: 'nonveg' };

const roti = (dish_id: string, slot: Meal['slot'] = 'dinner'): Meal => ({ shape: 'roti', slot, base_id: 'phulka', dish_id });
const rice = (dish_id: string, slot: 'lunch' | 'dinner' = 'lunch'): Meal => ({ shape: 'rice', slot, base_id: 'plain-rice', dish_id });
const solo = (dish_id: string, slot: Meal['slot']): Meal => ({ shape: 'standalone', slot, dish_id });

const day = (b?: Meal, l?: Meal, d?: Meal, date = '2026-12-28'): Day => ({
  date, meals: { ...(b && { breakfast: b }), ...(l && { lunch: l }), ...(d && { dinner: d }) },
});
const codes = (v: DayViolation[]) => v.map((x) => x.code);

describe('validateDay: valid days', () => {
  it('poha, rajma-chawal, aloo gobi + roti', () => {
    expect(validateDay(day(solo('kanda-poha', 'breakfast'), rice('rajma'), roti('aloo-gobi')), household, cat)).toEqual([]);
  });

  it('idli at breakfast does not use the rice slot (C1)', () => {
    expect(validateDay(day(solo('idli-sambar', 'breakfast'), rice('sambar'), roti('bhindi-masala')), household, cat)).toEqual([]);
  });

  it('rice at dinner is valid when lunch was roti (only weighted down by the planner)', () => {
    expect(validateDay(day(solo('upma', 'breakfast'), roti('chole', 'lunch'), rice('dal-tadka', 'dinner')), household, cat)).toEqual([]);
  });

  it('a non-rice standalone after a rice lunch is valid (C2: pav bhaji does not consume rice)', () => {
    expect(validateDay(day(solo('kanda-poha', 'breakfast'), rice('dal-tadka'), solo('pav-bhaji', 'dinner')), household, cat)).toEqual([]);
  });

  it('gravy works on roti too, and a roti meal at breakfast is fine', () => {
    expect(validateDay(day(roti('egg-bhurji', 'breakfast'), roti('dal-tadka', 'lunch'), roti('butter-chicken')), household, cat)).toEqual([]);
  });

  it('a household planning only dinner needs only dinner', () => {
    const h = { ...household, slots: ['dinner' as const] };
    expect(validateDay(day(undefined, undefined, rice('rajma', 'dinner')), h, cat)).toEqual([]);
  });
});

describe('validateDay: meal-shape rules', () => {
  it('rejects a dry sabzi with rice', () => {
    expect(codes(validateDay(day(undefined, rice('aloo-gobi'), undefined), { ...household, slots: ['lunch'] }, cat)))
      .toEqual(['texture_shape_mismatch']);
  });

  it('rejects a rice-only gravy on roti (sambar + roti)', () => {
    expect(codes(validateDay(day(undefined, undefined, roti('sambar')), { ...household, slots: ['dinner'] }, cat)))
      .toEqual(['base_not_allowed_for_dish']);
  });

  it('rejects a standalone served on a base, and a gravy served standalone', () => {
    const h = { ...household, slots: ['lunch' as const, 'dinner' as const] };
    expect(codes(validateDay(day(undefined, rice('hyderabadi-chicken-biryani'), solo('rajma', 'dinner')), h, cat)))
      .toEqual(['texture_shape_mismatch', 'texture_shape_mismatch']);
  });

  it('rejects a rice base in a roti meal', () => {
    const m: Meal = { shape: 'roti', slot: 'dinner', base_id: 'plain-rice', dish_id: 'aloo-gobi' };
    expect(codes(validateDay(day(undefined, undefined, m), { ...household, slots: ['dinner'] }, cat))).toEqual(['base_kind_mismatch']);
  });

  it('rejects rice at breakfast, whether a rice meal or a rice standalone', () => {
    const h = { ...household, slots: ['breakfast' as const] };
    const riceMeal = { shape: 'rice', slot: 'breakfast', base_id: 'plain-rice', dish_id: 'dal-tadka' } as unknown as Meal;
    expect(codes(validateDay(day(riceMeal), h, cat))).toContain('rice_at_breakfast');
    expect(codes(validateDay(day(solo('lemon-rice', 'breakfast')), h, cat))).toContain('rice_at_breakfast');
  });

  it('rejects dishes outside their meal slots and outside the diet', () => {
    const h: Household = { ...household, diet: 'egg', slots: ['dinner'] };
    expect(codes(validateDay(day(undefined, undefined, solo('kanda-poha', 'dinner')), h, cat))).toEqual(['dish_not_for_slot']);
    expect(codes(validateDay(day(undefined, undefined, rice('chicken-curry', 'dinner')), h, cat))).toEqual(['diet_violation']);
    expect(validateDay(day(undefined, undefined, rice('goan-egg-curry', 'dinner')), h, cat)).toEqual([]);
  });

  it('rejects unknown ids', () => {
    const m: Meal = { shape: 'roti', slot: 'dinner', base_id: 'naan', dish_id: 'aloo-gobi' };
    expect(codes(validateDay(day(undefined, undefined, m), { ...household, slots: ['dinner'] }, cat))).toEqual(['unknown_base']);
    expect(codes(validateDay(day(undefined, undefined, roti('pizza')), { ...household, slots: ['dinner'] }, cat))).toEqual(['unknown_dish']);
  });
});

describe('validateDay: day-level rules', () => {
  it('rejects two rice meals in a day', () => {
    const v = validateDay(day(solo('upma', 'breakfast'), rice('rajma'), rice('sambar', 'dinner')), household, cat);
    expect(v).toEqual([{ code: 'multiple_rice_meals', slots: ['lunch', 'dinner'] }]);
  });

  it('lifts the rice cap for rice-led households (South / East cuisine, or overridden)', () => {
    const south: Household = { ...household, cuisines: ['south'] };
    expect(validateDay(day(solo('upma', 'breakfast'), rice('rasam'), rice('sambar', 'dinner')), south, cat)).toEqual([]);
    const overridden: Household = { ...household, cuisines: ['north'], food_region: 'rice_led' };
    expect(validateDay(day(solo('upma', 'breakfast'), rice('rajma'), rice('dal-tadka', 'dinner')), overridden, cat)).toEqual([]);
  });

  it('counts rice-based standalones against the rice slot (C2)', () => {
    const v = validateDay(day(solo('upma', 'breakfast'), rice('rajma'), solo('hyderabadi-chicken-biryani', 'dinner')), household, cat);
    expect(codes(v)).toEqual(['multiple_rice_meals']);
    const v2 = validateDay(day(solo('upma', 'breakfast'), solo('curd-rice', 'lunch'), rice('dal-tadka', 'dinner')), household, cat);
    expect(codes(v2)).toEqual(['multiple_rice_meals']);
  });

  it('rejects the same dish twice in a day (cook once means one session, not one dish eaten twice)', () => {
    const v = validateDay(day(solo('upma', 'breakfast'), rice('dal-tadka'), roti('dal-tadka', 'dinner')), household, cat);
    expect(v).toEqual([{ code: 'dish_repeated_in_day', dish_id: 'dal-tadka', slots: ['lunch', 'dinner'] }]);
  });

  it('requires exactly the household slots, keyed correctly', () => {
    expect(codes(validateDay(day(undefined, rice('rajma'), roti('aloo-gobi')), household, cat))).toEqual(['slot_missing']);
    const h = { ...household, slots: ['lunch' as const] };
    expect(codes(validateDay(day(undefined, rice('rajma'), roti('aloo-gobi')), h, cat))).toEqual(['slot_not_planned']);
    expect(codes(validateDay({ date: '2026-12-28', meals: { lunch: roti('aloo-gobi', 'dinner') } }, h, cat))).toEqual(['slot_mismatch']);
  });
});

describe('diet and veg days', () => {
  // 2026-12-28 is a Monday, 2026-12-29 a Tuesday.
  const dinnerOnly = { slots: ['dinner' as const] };
  const nonvegTue: Household = { ...household, ...dinnerOnly, diet: 'nonveg', veg_days: ['tue'] };
  const eggSat: Household = { ...household, ...dinnerOnly, diet: 'egg', veg_days: ['sat'] };
  const pureVeg: Household = { ...common, ...dinnerOnly, diet: 'veg' };
  const on = (date: string, m: Meal) => day(undefined, undefined, m, date);

  it('maps calendar dates to weekdays across a year boundary', () => {
    expect(weekdayOf('2026-12-28')).toBe('mon');
    expect(weekdayOf('2027-01-03')).toBe('sun');
  });

  it('veg households get no egg, ever', () => {
    expect(codes(validateDay(on('2026-12-28', rice('goan-egg-curry', 'dinner')), pureVeg, cat))).toEqual(['diet_violation']);
    expect(validateDay(on('2026-12-28', rice('rajma', 'dinner')), pureVeg, cat)).toEqual([]);
  });

  it('a veg day excludes both meat and egg, and only on that weekday', () => {
    expect(codes(validateDay(on('2026-12-29', rice('chicken-curry', 'dinner')), nonvegTue, cat))).toEqual(['veg_day_violation']);
    expect(codes(validateDay(on('2026-12-29', rice('goan-egg-curry', 'dinner')), nonvegTue, cat))).toEqual(['veg_day_violation']);
    expect(validateDay(on('2026-12-29', rice('rajma', 'dinner')), nonvegTue, cat)).toEqual([]);
    expect(validateDay(on('2026-12-28', rice('chicken-curry', 'dinner')), nonvegTue, cat)).toEqual([]);
  });

  it('egg households lose egg on their veg day; meat stays a diet violation, not a veg-day one', () => {
    expect(codes(validateDay(on('2027-01-02', rice('goan-egg-curry', 'dinner')), eggSat, cat))).toEqual(['veg_day_violation']);
    expect(codes(validateDay(on('2027-01-02', rice('chicken-curry', 'dinner')), eggSat, cat))).toEqual(['diet_violation']);
    expect(validateDay(on('2027-01-01', rice('goan-egg-curry', 'dinner')), eggSat, cat)).toEqual([]);
  });

  it('an empty veg_days list changes nothing', () => {
    expect(effectiveDiet({ diet: 'nonveg', veg_days: [] }, '2026-12-29')).toBe('nonveg');
  });

  it('a veg household cannot carry veg_days, at compile time or at runtime', () => {
    // @ts-expect-error veg_days is not allowed on a veg household
    const bad: Household = { ...pureVeg, veg_days: ['tue'] };
    expect(validateHousehold(bad).map((v) => v.code)).toEqual(['veg_days_on_veg_household']);
  });

  it('rejects unknown or repeated weekdays', () => {
    const bad = { ...nonvegTue, veg_days: ['tue', 'tue', 'tuesday'] } as unknown as Household;
    expect(validateHousehold(bad).map((v) => v.code)).toEqual(['veg_day_invalid_or_repeated', 'veg_day_invalid_or_repeated']);
  });
});

describe('validateWeek', () => {
  const good = (date: string) => day(solo('kanda-poha', 'breakfast'), rice('rajma'), roti('aloo-gobi'), date);
  const dates = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'];

  it('accepts seven consecutive valid days starting Monday, across a year boundary', () => {
    const w: Week = { week_of: '2026-12-28', days: dates.map(good) };
    expect(validateWeek(w, household, cat)).toEqual([]);
  });

  it('rejects a non-Monday start, a short week, out-of-order dates, and reports bad days', () => {
    expect(validateWeek({ week_of: '2026-12-29', days: dates.slice(1).map(good) }, household, cat).map((v) => v.code))
      .toEqual(expect.arrayContaining(['week_of_not_monday', 'wrong_day_count']));
    const swapped = [...dates]; [swapped[1], swapped[2]] = [swapped[2]!, swapped[1]!];
    expect(validateWeek({ week_of: '2026-12-28', days: swapped.map(good) }, household, cat).map((v) => v.code))
      .toEqual(['date_out_of_sequence', 'date_out_of_sequence']);
    const days = dates.map(good);
    days[3] = day(solo('kanda-poha', 'breakfast'), rice('rajma'), rice('sambar', 'dinner'), dates[3]);
    expect(validateWeek({ week_of: '2026-12-28', days }, household, cat))
      .toEqual([{ code: 'day', date: '2026-12-31', violations: [{ code: 'multiple_rice_meals', slots: ['lunch', 'dinner'] }] }]);
  });
});

describe('household', () => {
  it('computes the weekly budget as per-person × size, in integer paise', () => {
    expect(householdBudgetWeeklyPaise(household)).toBe(525_000); // ₹1,750 × 3 = ₹5,250
  });

  it('rejects bad size, budget and slots', () => {
    expect(validateHousehold(household)).toEqual([]);
    const bad: Household = { ...household, members: [], budget_per_person_weekly_paise: 1500.5, slots: ['lunch', 'lunch'] };
    expect(validateHousehold(bad).map((v) => v.code)).toEqual(['no_members', 'budget_invalid', 'slot_invalid_or_repeated']);
    expect(validateHousehold({ ...household, slots: [] }).map((v) => v.code)).toEqual(['no_slots']);
  });
});

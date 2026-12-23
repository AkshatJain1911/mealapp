import { describe, expect, it } from 'vitest';
import { bases, dishes, ingredients } from '@mealapp/data';
import { buildCatalogue, effectiveDiet, weekdayOf, type Day, type Household, type Meal, type Week } from './types';
import { householdBudgetWeeklyPaise, validateHousehold } from './household';
import { cookMinutes, isCarriedForward, validateDay, validateWeek, type DayViolation } from './validate';

const cat = buildCatalogue(dishes, bases);

const common = {
  id: 'h1', wa_number: '+910000000000', members: ['large', 'medium', 'medium'] as Household['members'],
  slots: ['breakfast', 'lunch', 'dinner'] as Household['slots'], budget_per_person_weekly_paise: 175_000,
  cuisines: [] as Household['cuisines'],
};
const household: Household = { ...common, diet: 'nonveg' };

const plate = (dish_id: string, slot: Meal['slot'] = 'dinner', base_id = 'phulka'): Meal => ({ shape: 'plate', slot, base_id, dish_id });
const onRice = (dish_id: string, slot: Meal['slot'] = 'lunch'): Meal => plate(dish_id, slot, 'plain-rice');
const thali = (dal_id: string, sabzi_id: string, base_id = 'phulka', slot: 'lunch' | 'dinner' = 'lunch'): Meal =>
  ({ shape: 'thali', slot, base_id, dal_id, sabzi_id });
const solo = (dish_id: string, slot: Meal['slot']): Meal => ({ shape: 'standalone', slot, dish_id });
const leftovers: Meal = { shape: 'leftovers', slot: 'dinner' };

const day = (b?: Meal, l?: Meal, d?: Meal, date = '2026-12-28'): Day => ({
  date, meals: { ...(b && { breakfast: b }), ...(l && { lunch: l }), ...(d && { dinner: d }) },
});
const codes = (v: DayViolation[]) => v.map((x) => x.code);
const LD = { ...household, slots: ['lunch', 'dinner'] as Household['slots'] };
const LDBase = LD;
const dinnerOnly = { ...household, slots: ['dinner'] as Household['slots'] };

describe('validateDay: valid days', () => {
  it('poha; rajma + jeera aloo on rice; jeera aloo carried forward to dinner with fresh rotis', () => {
    const d = day(solo('kanda-poha', 'breakfast'), thali('rajma', 'jeera-aloo', 'plain-rice'), plate('jeera-aloo'));
    expect(validateDay(d, household, cat)).toEqual([]);
    expect(isCarriedForward(d, 'dinner')).toBe(true);
    expect(cookMinutes(d, cat)).toBe(60 + 20 + 20 + 20); // the sabzi is not cooked twice
  });

  it('a sabzi-and-roti lunch then one quick dish: egg bhurji with roti', () => {
    expect(validateDay(day(solo('upma', 'breakfast'), plate('aloo-gobi', 'lunch'), plate('egg-bhurji')), household, cat)).toEqual([]);
  });

  it('idli at breakfast does not use the rice slot; sambar thali on rice; omelette dinner', () => {
    expect(validateDay(day(solo('idli', 'breakfast'), thali('sambar', 'goan-egg-curry', 'plain-rice'), solo('masala-omelette', 'dinner')), household, cat)).toEqual([]);
  });

  it('a gravy sabzi may sit on the thali base when it suits it; a dry sabzi goes with either', () => {
    expect(validateDay(day(undefined, thali('dal-tadka', 'goan-egg-curry', 'plain-rice'), leftovers), LD, cat)).toEqual([]);
    expect(validateDay(day(undefined, thali('dal-tadka', 'bhindi-masala', 'plain-rice'), leftovers), LD, cat)).toEqual([]);
  });

  it('a weekend special replaces the thali: chole-puri, then khichdi', () => {
    expect(validateDay(day(undefined, plate('chole', 'lunch', 'puri'), solo('moong-dal-khichdi', 'dinner')), LD, cat)).toEqual([]);
  });

  it('a household planning only dinner has its thali at dinner', () => {
    const h = { ...household, slots: ['dinner' as const] };
    expect(validateDay(day(undefined, undefined, thali('rajma', 'jeera-aloo', 'plain-rice', 'dinner')), h, cat)).toEqual([]);
  });

  it('the evening snack is a standalone from the snack list', () => {
    const h = { ...household, slots: ['snack' as const] };
    expect(validateDay({ date: '2026-12-28', meals: { snack: solo('masala-chaas', 'snack') } }, h, cat)).toEqual([]);
    expect(codes(validateDay({ date: '2026-12-28', meals: { snack: solo('kanda-poha', 'snack') } }, h, cat))).toEqual(['dish_not_for_slot']);
  });
});

describe('validateDay: meal-shape rules', () => {
  const lunchOnly = { ...household, slots: ['lunch' as const] };
  const dinnerOnly = { ...household, slots: ['dinner' as const] };

  it('rejects rajma with phulka: the dal decides the thali base', () => {
    expect(validateDay(day(undefined, thali('rajma', 'jeera-aloo'), undefined), lunchOnly, cat))
      .toEqual([{ code: 'base_not_allowed_for_dish', slot: 'lunch', dish_id: 'rajma' }]);
  });

  it('rejects a gravy sabzi on a base it does not suit (macher jhol with roti)', () => {
    expect(validateDay(day(undefined, undefined, thali('dal-tadka', 'macher-jhol', 'phulka', 'dinner')), dinnerOnly, cat))
      .toEqual([{ code: 'base_not_allowed_for_dish', slot: 'dinner', dish_id: 'macher-jhol' }]);
  });

  it('rejects two sabzis, or two dals, at a thali', () => {
    expect(codes(validateDay(day(undefined, thali('aloo-gobi', 'jeera-aloo'), undefined), lunchOnly, cat))).toEqual(['course_mismatch']);
    expect(codes(validateDay(day(undefined, undefined, thali('dal-tadka', 'moong-dal', 'phulka', 'dinner')), dinnerOnly, cat))).toEqual(['course_mismatch', 'multiple_dals']);
  });

  it('serves sarson ka saag only with makki di roti, never phulka; makki carries no thali', () => {
    expect(validateDay(day(undefined, plate('sarson-ka-saag', 'lunch', 'makki-roti'), undefined), lunchOnly, cat)).toEqual([]);
    expect(validateDay(day(undefined, plate('sarson-ka-saag', 'lunch', 'phulka'), undefined), lunchOnly, cat))
      .toEqual([{ code: 'base_not_allowed_for_dish', slot: 'lunch', dish_id: 'sarson-ka-saag' }]);
    expect(codes(validateDay(day(undefined, thali('dal-tadka', 'jeera-aloo', 'makki-roti'), undefined), lunchOnly, cat))).toContain('base_kind_mismatch');
  });

  it('rejects the same vegetable family leading two dishes in a day: patta gobhi, then gobhi paratha', () => {
    const withIngredients = buildCatalogue(dishes, bases, ingredients);
    const gobhiTwice = day(undefined, plate('patta-gobhi', 'lunch'), solo('gobhi-paratha', 'dinner'));
    expect(validateDay(gobhiTwice, LD, withIngredients))
      .toEqual([{ code: 'vegetable_repeated_in_day', family: 'gobhi', dish_ids: ['patta-gobhi', 'gobhi-paratha'] }]);
    // Aloo gobi is led by gobhi, jeera aloo by aloo: no clash. A carried-forward sabzi is not a repeat.
    expect(validateDay(day(solo('gobhi-paratha', 'breakfast'), plate('jeera-aloo', 'lunch'), plate('jeera-aloo')), household, withIngredients)).toEqual([]);
  });

  it('rejects a thali on puri: puri is for special plates only', () => {
    expect(codes(validateDay(day(undefined, thali('chole', 'jeera-aloo', 'puri'), undefined), lunchOnly, cat))).toEqual(['base_kind_mismatch']);
  });

  it('rejects a dry sabzi on rice and a rice-only gravy on roti', () => {
    expect(codes(validateDay(day(undefined, onRice('aloo-gobi'), undefined), lunchOnly, cat))).toEqual(['texture_shape_mismatch']);
    expect(codes(validateDay(day(undefined, undefined, plate('sambar')), dinnerOnly, cat))).toEqual(['base_not_allowed_for_dish']);
  });

  it('rejects a standalone served on a base, and a gravy served standalone', () => {
    expect(codes(validateDay(day(undefined, onRice('curd-rice'), solo('rajma', 'dinner')), LD, cat)))
      .toEqual(['texture_shape_mismatch', 'texture_shape_mismatch']);
  });

  it('rejects rice at breakfast, whether a rice plate or a rice standalone', () => {
    const h = { ...household, slots: ['breakfast' as const] };
    expect(codes(validateDay(day(onRice('dal-tadka', 'breakfast')), h, cat))).toContain('rice_at_breakfast');
    expect(codes(validateDay(day(solo('lemon-rice', 'breakfast')), h, cat))).toContain('rice_at_breakfast');
  });

  it('rejects dishes outside their meal slots and outside the diet', () => {
    const h: Household = { ...household, diet: 'egg', slots: ['dinner'] };
    expect(codes(validateDay(day(undefined, undefined, solo('kanda-poha', 'dinner')), h, cat))).toEqual(['dish_not_for_slot']);
    expect(codes(validateDay(day(undefined, undefined, onRice('chicken-curry', 'dinner')), h, cat))).toEqual(['diet_violation']);
    expect(validateDay(day(undefined, undefined, onRice('goan-egg-curry', 'dinner')), h, cat)).toEqual([]);
  });

  it('rejects unknown ids', () => {
    expect(codes(validateDay(day(undefined, undefined, plate('aloo-gobi', 'dinner', 'naan')), dinnerOnly, cat))).toEqual(['unknown_base']);
    expect(codes(validateDay(day(undefined, undefined, plate('pizza')), dinnerOnly, cat))).toEqual(['unknown_dish']);
  });
});

describe('validateDay: one main session a day', () => {
  it('rejects two rice meals in a day for a wheat-led or mixed household', () => {
    const v = validateDay(day(undefined, solo('curd-rice', 'lunch'), onRice('dal-tadka', 'dinner')), LD, cat);
    expect(v).toEqual([{ code: 'multiple_rice_meals', slots: ['lunch', 'dinner'] }]);
  });

  it('lifts the rice cap for rice-led households (South / East cuisine, or overridden)', () => {
    const d = day(undefined, thali('sambar', 'beans-poriyal', 'plain-rice'), solo('curd-rice', 'dinner'));
    expect(validateDay(d, { ...LD, cuisines: ['south'] }, cat)).toEqual([]);
    expect(validateDay(d, { ...LD, cuisines: ['north'], food_region: 'rice_led' }, cat)).toEqual([]);
    expect(codes(validateDay(d, LD, cat))).toEqual(['multiple_rice_meals', 'dry_sabzi_not_carried']);
  });

  it('carries a dry sabzi at a rice lunch forward to dinner: it is cooked for the evening rotis', () => {
    const lunch = thali('dal-tadka', 'aloo-gobi', 'plain-rice');
    expect(validateDay(day(undefined, lunch, plate('aloo-gobi')), LD, cat)).toEqual([]);
    expect(validateDay(day(undefined, lunch, leftovers), LD, cat)).toEqual([]); // the leftovers night eats it
    expect(validateDay(day(undefined, lunch, plate('egg-bhurji')), LD, cat))
      .toEqual([{ code: 'dry_sabzi_not_carried', dish_id: 'aloo-gobi' }]);
    // A gravy sabzi at a rice lunch, or a dry one at a roti lunch, may be followed by a quick dish.
    expect(validateDay(day(undefined, thali('dal-tadka', 'goan-egg-curry', 'plain-rice'), solo('masala-omelette', 'dinner')), LD, cat)).toEqual([]);
    expect(validateDay(day(undefined, plate('aloo-gobi', 'lunch'), plate('egg-bhurji')), LD, cat)).toEqual([]);
    // Rice-led: poriyal with sambar-rice is the meal itself, not a roti dish in waiting.
    expect(validateDay(day(undefined, thali('sambar', 'beans-poriyal', 'plain-rice'), solo('masala-omelette', 'dinner')), { ...LD, cuisines: ['south'] }, cat)).toEqual([]);
  });

  it('rejects two sabzis and a dinner dish: a fresh dinner after a main lunch is not a second sabzi', () => {
    expect(validateDay(day(undefined, thali('moong-dal', 'aloo-matar', 'plain-rice'), plate('patta-gobhi')), LD, cat))
      .toEqual([{ code: 'second_sabzi', dish_id: 'patta-gobhi' }]);
    expect(validateDay(day(undefined, plate('jeera-aloo', 'lunch'), plate('patta-gobhi')), LD, cat))
      .toEqual([{ code: 'second_sabzi', dish_id: 'patta-gobhi' }]);
  });

  it('rejects a slow dinner after a main lunch (pav bhaji is not a quick cook)', () => {
    expect(codes(validateDay(day(undefined, plate('jeera-aloo', 'lunch'), solo('pav-bhaji', 'dinner')), LD, cat))).toEqual(['dinner_not_quick']);
  });

  it('rejects a second dal in the day, and a dal with a legume curry', () => {
    expect(validateDay(day(undefined, thali('moong-dal', 'aloo-matar', 'plain-rice'), plate('dal-tadka')), LD, cat))
      .toContainEqual({ code: 'multiple_dals', dish_ids: ['moong-dal', 'dal-tadka'] });
    expect(codes(validateDay(day(undefined, plate('chole', 'lunch', 'puri'), plate('dal-tadka')), LD, cat))).toContain('multiple_dals');
  });

  it('serves dal with roti at lunch everywhere but Delhi and UP: an explicit state list, not the cereal regime', () => {
    const dalRotiLunch = day(undefined, thali('dal-tadka', 'aloo-gobi'), plate('aloo-gobi'));
    // Relaxed across the rest of the mixed belt too: dal-baati, dal-bafla, dal-roti, rotli, poli.
    for (const home_state of ['punjab', 'rajasthan', 'madhya-pradesh', 'bihar', 'gujarat', 'maharashtra', 'tamil-nadu', 'west-bengal'] as const)
      expect(validateDay(dalRotiLunch, { ...LD, home_state }, cat), home_state).toEqual([]);
    for (const home_state of ['delhi', 'uttar-pradesh'] as const)
      expect(codes(validateDay(dalRotiLunch, { ...LD, home_state }, cat)), home_state).toContain('dal_at_roti_lunch');
    // No home state: relaxed, North-only included. Strict is the minority rule even within the North.
    expect(validateDay(dalRotiLunch, { ...LD, cuisines: ['north'] }, cat)).toEqual([]);
    expect(validateDay(dalRotiLunch, { ...LD, cuisines: ['south'] }, cat)).toEqual([]);
    expect(validateDay(dalRotiLunch, { ...LD, cuisines: [] }, cat)).toEqual([]);
  });

  it('serves pongal at breakfast as a tiffin, like idli: it never takes the day\'s rice slot', () => {
    const breakfastLunch = { ...household, slots: ['breakfast', 'lunch', 'dinner'] as Household['slots'] };
    const d = day(solo('pongal', 'breakfast'), thali('dal-tadka', 'aloo-matar', 'plain-rice'), plate('aloo-matar'));
    expect(validateDay(d, breakfastLunch, cat)).toEqual([]);
  });

  it('never serves dal at a lunch without rice in a Delhi or UP household: a roti lunch is sabzi + phulka (founder rule)', () => {
    const LD = { ...LDBase, home_state: 'delhi' as const };
    expect(validateDay(day(undefined, thali('dal-tadka', 'aloo-gobi'), plate('aloo-gobi')), LD, cat))
      .toEqual([{ code: 'dal_at_roti_lunch', dish_id: 'dal-tadka' }]);
    expect(validateDay(day(undefined, plate('dal-tadka', 'lunch'), leftovers), LD, cat))
      .toEqual([{ code: 'dal_at_roti_lunch', dish_id: 'dal-tadka' }]);
    // With rice it is the canonical lunch; rajma and chole are legume curries, not dals.
    expect(validateDay(day(undefined, thali('dal-tadka', 'aloo-gobi', 'plain-rice'), plate('aloo-gobi')), LD, cat)).toEqual([]);
    expect(validateDay(day(undefined, plate('chole', 'lunch', 'puri'), solo('moong-dal-khichdi', 'dinner')), LD, cat)).toEqual([]);
    // Lunch only: dal with roti at dinner, after a sabzi-and-roti lunch, is fine.
    expect(validateDay(day(undefined, plate('aloo-gobi', 'lunch'), plate('dal-tadka')), LD, cat)).toEqual([]);
    expect(validateDay(day(undefined, undefined, thali('dal-tadka', 'aloo-gobi', 'phulka', 'dinner')), dinnerOnly, cat)).toEqual([]);
  });

  it('carries forward a sabzi from a sabzi-and-roti lunch, but never a legume curry', () => {
    const d = day(undefined, plate('aloo-gobi', 'lunch'), plate('aloo-gobi'));
    expect(validateDay(d, LD, cat)).toEqual([]);
    expect(isCarriedForward(d, 'dinner')).toBe(true);
    expect(codes(validateDay(day(undefined, plate('chole', 'lunch', 'puri'), plate('chole', 'dinner', 'plain-rice')), LD, cat)))
      .toContain('dish_repeated_in_day');
  });

  it('caps lunch + dinner cooking at 120 minutes', () => {
    // rajma 60 + aloo gobi 30 + rice 20 + rotis again at dinner 20 = 130
    expect(validateDay(day(undefined, thali('rajma', 'aloo-gobi', 'plain-rice'), plate('aloo-gobi')), LD, cat))
      .toEqual([{ code: 'cook_time_exceeded', minutes: 130 }]);
  });

  it('only the thali sabzi may be carried forward: never the dal', () => {
    expect(validateDay(day(undefined, thali('dal-tadka', 'goan-egg-curry', 'plain-rice'), plate('dal-tadka')), LD, cat))
      .toEqual([{ code: 'dish_repeated_in_day', dish_id: 'dal-tadka', slots: ['lunch', 'dinner'] }]);
  });

  it('allows one thali a day', () => {
    expect(codes(validateDay(day(undefined, thali('moong-dal', 'jeera-aloo'), thali('masoor-dal', 'patta-gobhi', 'phulka', 'dinner')), LD, cat)))
      .toContain('multiple_thalis');
  });

  it('requires exactly the household slots, keyed correctly', () => {
    const d = day(undefined, thali('rajma', 'jeera-aloo', 'plain-rice'), plate('jeera-aloo'));
    expect(codes(validateDay(d, household, cat))).toEqual(['slot_missing']);
    expect(codes(validateDay(d, { ...household, slots: ['lunch'] }, cat))).toEqual(['slot_not_planned']);
    expect(codes(validateDay({ date: '2026-12-28', meals: { lunch: plate('aloo-gobi', 'dinner') } }, { ...household, slots: ['lunch'] }, cat))).toEqual(['slot_mismatch']);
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
    expect(codes(validateDay(on('2026-12-28', onRice('goan-egg-curry', 'dinner')), pureVeg, cat))).toEqual(['diet_violation']);
    expect(validateDay(on('2026-12-28', onRice('rajma', 'dinner')), pureVeg, cat)).toEqual([]);
  });

  it('a veg day excludes both meat and egg, and only on that weekday', () => {
    expect(codes(validateDay(on('2026-12-29', onRice('chicken-curry', 'dinner')), nonvegTue, cat))).toEqual(['veg_day_violation']);
    expect(codes(validateDay(on('2026-12-29', onRice('goan-egg-curry', 'dinner')), nonvegTue, cat))).toEqual(['veg_day_violation']);
    expect(validateDay(on('2026-12-29', onRice('rajma', 'dinner')), nonvegTue, cat)).toEqual([]);
    expect(validateDay(on('2026-12-28', onRice('chicken-curry', 'dinner')), nonvegTue, cat)).toEqual([]);
  });

  it('egg households lose egg on their veg day; meat stays a diet violation, not a veg-day one', () => {
    expect(codes(validateDay(on('2027-01-02', onRice('goan-egg-curry', 'dinner')), eggSat, cat))).toEqual(['veg_day_violation']);
    expect(codes(validateDay(on('2027-01-02', onRice('chicken-curry', 'dinner')), eggSat, cat))).toEqual(['diet_violation']);
    expect(validateDay(on('2027-01-01', onRice('goan-egg-curry', 'dinner')), eggSat, cat)).toEqual([]);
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
  const good = (date: string) => day(solo('kanda-poha', 'breakfast'), thali('rajma', 'jeera-aloo', 'plain-rice'), plate('jeera-aloo'), date);
  const dates = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'];

  it('accepts seven consecutive valid days starting Monday, across a year boundary', () => {
    const w: Week = { week_of: '2026-12-28', days: dates.map(good) };
    expect(validateWeek(w, household, cat)).toEqual([]);
  });

  it('accepts a week that starts on any day', () => {
    const thu = ['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05', '2027-01-06'];
    expect(validateWeek({ week_of: '2026-12-31', days: thu.map(good) }, household, cat)).toEqual([]);
  });

  it('rejects a short week, out-of-order dates, and reports bad days', () => {
    expect(validateWeek({ week_of: '2026-12-29', days: dates.slice(1).map(good) }, household, cat).map((v) => v.code)).toEqual(['wrong_day_count']);
    const swapped = [...dates]; [swapped[1], swapped[2]] = [swapped[2]!, swapped[1]!];
    expect(validateWeek({ week_of: '2026-12-28', days: swapped.map(good) }, household, cat).map((v) => v.code))
      .toEqual(['date_out_of_sequence', 'date_out_of_sequence']);
    const days = dates.map(good);
    days[3] = day(solo('kanda-poha', 'breakfast'), thali('dal-tadka', 'goan-egg-curry', 'plain-rice'), solo('egg-fried-rice', 'dinner'), dates[3]);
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
    expect(validateHousehold({ ...household, slots: ['lunch', 'snack'] })).toEqual([]);
  });

  it('rejects unknown themes and leftovers days; null switches a theme off', () => {
    expect(validateHousehold({ ...household, themes: { mon: null, fri: 'fun' }, leftovers_day: null })).toEqual([]);
    const bad = { ...household, themes: { mon: 'pizza', funday: 'fun' }, leftovers_day: 'someday' } as unknown as Household;
    expect(validateHousehold(bad).map((v) => v.code)).toEqual(['theme_invalid', 'theme_invalid', 'leftovers_day_invalid']);
  });
});

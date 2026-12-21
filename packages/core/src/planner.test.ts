import { describe, expect, it } from 'vitest';
import { bases, dishes, ingredients, priceSeeds } from '@mealapp/data';
import { buildCatalogue, effectiveDiet, type Day, type Household, type MealSlot } from './types';
import {
  BATCH_FLOOR, PORTION, batchFor, cookingFor, eaterUnits, groceryList, perUnitRecipe, rebaseFactor, scaleFor,
  standalonePortionChecks,
} from './quantities';
import { cerealRegime, defaultDietFor, foodRegionFor, nonvegSittingsPerWeek } from './household';
import { PANEER_SITTINGS_PER_WEEK, SABZI_GAP_DAYS, dishPool, planWeek } from './planner';
import { consumesRice, validateWeek } from './validate';

const cat = buildCatalogue(dishes, bases, ingredients, priceSeeds);
const dish = (id: string) => cat.dishes.get(id)!;
const qtyOf = (m: Map<string, number>, id: string) => m.get(id) ?? 0;

const northVeg: Household = {
  id: 'h', wa_number: '+91', members: ['large', 'medium', 'small'], budget_per_person_weekly_paise: 1800_00,
  diet: 'veg', cuisines: ['north'], slots: ['breakfast', 'lunch', 'dinner'],
};
const WEEK = '2027-01-04';

describe('portion model', () => {
  it('weights members large 1 / medium 0.85 / small 0.6', () => {
    expect(eaterUnits(['large', 'medium', 'small'])).toBeCloseTo(2.45);
  });

  it('scales oil by n^0.8, whole spice ×1.3 and ground masala ×1.5 per doubling, staples linearly', () => {
    expect(scaleFor('linear', 4)).toBe(4);
    expect(scaleFor('oil', 2)).toBeCloseTo(2 ** 0.8);
    expect(scaleFor('whole_spice', 2)).toBeCloseTo(1.3);
    expect(scaleFor('whole_spice', 4)).toBeCloseTo(1.69);
    expect(scaleFor('ground_spice', 2)).toBeCloseTo(1.5);
  });

  it('re-bases dal to 22 g per large-adult sitting', () => {
    const toor = perUnitRecipe(dish('dal-tadka'), cat).find((x) => x.ingredient_id === 'toor-dal')!;
    expect(toor.qty_per_serving).toBeCloseTo(PORTION.pulse_g);
  });

  it('re-bases paneer to 40 g and a mixed sabzi to its density-weighted edible target', () => {
    const paneer = perUnitRecipe(dish('palak-paneer'), cat).find((x) => x.ingredient_id === 'paneer')!;
    expect(paneer.qty_per_serving).toBeCloseTo(PORTION.paneer_g);
    // aloo gobi: edible veg = Σ as-bought × yield should land between root (100) and regular (115) targets.
    const edible = perUnitRecipe(dish('aloo-gobi'), cat)
      .filter((x) => cat.ingredients.get(x.ingredient_id)!.food_group === 'vegetable')
      .reduce((s, x) => s + x.qty_per_serving * cat.ingredients.get(x.ingredient_id)!.yield_factor, 0);
    expect(edible).toBeGreaterThan(100);
    expect(edible).toBeLessThan(115);
  });

  it('never scales a recipe up, and leaves standalones on recipe quantities', () => {
    for (const d of dishes) expect(rebaseFactor(d, cat), d.id).toBeLessThanOrEqual(1);
    expect(rebaseFactor(dish('rasam'), cat)).toBe(1);
    expect(rebaseFactor(dish('kanda-poha'), cat)).toBe(1);
  });
});

describe('batches: floors and cook once, eat twice', () => {
  it('never orders less than 90 g dal, even for one small eater', () => {
    const b = batchFor(dish('dal-tadka'), ['lunch'], eaterUnits(['small']), cat);
    expect(qtyOf(b.quantities, 'toor-dal')).toBeCloseTo(BATCH_FLOOR.pulse_g);
    expect(b.floor_applied).toBe(true);
  });

  it('never orders less than 250 g of primary vegetable', () => {
    const b = batchFor(dish('bhindi-masala'), ['dinner'], eaterUnits(['small']), cat);
    expect(qtyOf(b.quantities, 'okra')).toBeCloseTo(BATCH_FLOOR.vegetable_g);
  });

  it('cooks one session a day: a different dish per sitting, one batch each, floors per dish, bases fresh', () => {
    const day: Day = { date: WEEK, meals: {
      lunch: { shape: 'rice', slot: 'lunch', base_id: 'plain-rice', dish_id: 'dal-tadka' },
      dinner: { shape: 'roti', slot: 'dinner', base_id: 'phulka', dish_id: 'aloo-gobi' },
    } };
    const h: Household = { ...northVeg, slots: ['lunch', 'dinner'] };
    const units = eaterUnits(h.members);
    const c = cookingFor(day, h, cat);
    expect(c.batches.map((b) => [b.dish_id, b.slots])).toEqual([['dal-tadka', ['lunch']], ['aloo-gobi', ['dinner']]]);
    // Dal for one sitting of 2.45 units is 54 g, under the 90 g floor: the floor applies to this dish alone.
    const dal = c.batches[0]!;
    expect(dal.floor_applied).toBe(true);
    expect(qtyOf(dal.quantities, 'toor-dal')).toBeCloseTo(BATCH_FLOOR.pulse_g);
    expect(c.batches[1]!.floor_applied).toBe(false);
    // Bases are fresh per sitting.
    expect(c.bases.map((b) => b.base_id)).toEqual(['plain-rice', 'phulka']);
    expect(qtyOf(c.bases[1]!.quantities, 'atta')).toBeCloseTo(90 * units);
  });

  it('scales sub-linearly within a batch: masala for 2× the portions is 1.5×, not 2×', () => {
    const big = { ...northVeg, members: ['large', 'large', 'large', 'large', 'large', 'large'] as Household['members'] };
    const one = batchFor(dish('dal-tadka'), ['lunch'], eaterUnits(big.members), cat);
    const two = batchFor(dish('dal-tadka'), ['lunch'], eaterUnits(big.members) * 2, cat);
    expect(qtyOf(two.quantities, 'red-chilli-powder') / qtyOf(one.quantities, 'red-chilli-powder')).toBeCloseTo(1.5);
    expect(qtyOf(two.quantities, 'toor-dal') / qtyOf(one.quantities, 'toor-dal')).toBeCloseTo(2);
  });
});

describe('standalone portions', () => {
  it.each(dishes.filter((d) => d.texture === 'standalone').map((d) => d.id))('%s stays within the portion-table limits', (id) => {
    for (const c of standalonePortionChecks(dish(id), cat)) expect(c.multiple, `${id} ${c.group}`).toBeLessThanOrEqual(c.limit);
  });
});

describe('grocery list', () => {
  it('rounds perishables up to whole packs and amortises monthly staples, all integer paise', () => {
    const day: Day = { date: WEEK, meals: { dinner: { shape: 'roti', slot: 'dinner', base_id: 'phulka', dish_id: 'aloo-gobi' } } };
    const g = groceryList([cookingFor(day, { ...northVeg, slots: ['dinner'] }, cat)], cat);
    const potato = g.lines.find((l) => l.ingredient_id === 'potato')!;
    expect(potato.cadence).toBe('weekly');
    expect(potato.packs).toBe(1);
    expect(potato.cost_paise).toBe(4000);
    const atta = g.lines.find((l) => l.ingredient_id === 'atta')!;
    expect(atta.cadence).toBe('monthly');
    expect(atta.cost_paise).toBeLessThan(29000); // a share, not a whole 5 kg bag
    for (const l of g.lines) expect(Number.isInteger(l.cost_paise), l.ingredient_id).toBe(true);
    expect(g.total_paise).toBe(g.weekly_paise + g.monthly_amortised_paise);
  });
});

describe('non-veg frequency by state', () => {
  const nv = (extra: Partial<Household>): Household => ({ ...northVeg, diet: 'nonveg', ...extra } as Household);

  it('defaults to 1 sitting a week, 2–3 in Kerala, Goa, Assam, Bengal and the North-East', () => {
    expect(nonvegSittingsPerWeek(nv({ cuisines: ['south'] }))).toEqual({ min: 1, max: 1 });
    expect(nonvegSittingsPerWeek(nv({ cuisines: ['south'], home_state: 'kerala' }))).toEqual({ min: 2, max: 3 });
    expect(nonvegSittingsPerWeek(nv({ cuisines: [], home_state: 'nagaland' }))).toEqual({ min: 2, max: 3 });
    expect(nonvegSittingsPerWeek(nv({ cuisines: ['east'] }))).toEqual({ min: 2, max: 3 });
    expect(nonvegSittingsPerWeek(nv({ cuisines: ['east'], home_state: 'bihar' }))).toEqual({ min: 1, max: 1 });
    expect(nonvegSittingsPerWeek({ ...northVeg })).toEqual({ min: 0, max: 0 });
  });

  it('pre-selects vegetarian for Punjab, Rajasthan and Haryana only', () => {
    expect(defaultDietFor('punjab')).toBe('veg');
    expect(defaultDietFor('rajasthan')).toBe('veg');
    expect(defaultDietFor('haryana')).toBe('veg');
    expect(defaultDietFor('kerala')).toBeUndefined();
    expect(defaultDietFor(undefined)).toBeUndefined();
  });

  it.each([
    ['south, no state', nv({ members: ['large', 'medium'], cuisines: ['south'] }), 1, 1],
    ['Kerala', nv({ members: ['large', 'medium'], cuisines: ['south'], home_state: 'kerala' }), 2, 3],
    ['Bengal via cuisine', nv({ members: ['large', 'medium'], cuisines: ['east'] }), 2, 3],
  ] as const)('%s: plans non-veg within the state default', (_, h, min, max) => {
    const r = planWeek(h, cat, { week_of: WEEK });
    const n = r.week.days.flatMap((d) => Object.values(d.meals)).filter((m) => dish(m.dish_id).type === 'nonveg').length;
    expect(n).toBeGreaterThanOrEqual(min);
    expect(n).toBeLessThanOrEqual(max);
  });
});

describe('food region', () => {
  it('derives the cereal regime from cuisines, overridable', () => {
    expect(foodRegionFor(['south'])).toBe('rice_led');
    expect(foodRegionFor(['east', 'south'])).toBe('rice_led');
    expect(foodRegionFor(['north'])).toBe('wheat_led');
    expect(foodRegionFor(['north', 'south'])).toBe('mixed');
    expect(foodRegionFor(['west'])).toBe('mixed');
    expect(foodRegionFor([])).toBe('mixed');
    expect(cerealRegime({ cuisines: ['north'], food_region: 'rice_led' })).toBe('rice_led');
  });
});

describe('planWeek', () => {
  const households: [string, Household][] = [
    ['north veg family', northVeg],
    ['south nonveg couple', { ...northVeg, members: ['large', 'medium'], diet: 'nonveg', cuisines: ['south'] }],
    ['egg flatshare, veg Tuesdays, no preference', { ...northVeg, members: ['large', 'large', 'medium'], diet: 'egg', veg_days: ['tue'], cuisines: [] }],
    ['single, dinner only', { ...northVeg, members: ['medium'], slots: ['dinner'], cuisines: ['west'] }],
  ];

  it.each(households)('%s: produces a valid week', (_, h) => {
    const r = planWeek(h, cat, { week_of: WEEK });
    expect(validateWeek(r.week, h, cat)).toEqual([]);
    expect(r.week.days).toHaveLength(7);
  });

  it.each(households)('%s: respects diet, veg days and cuisine', (_, h) => {
    const r = planWeek(h, cat, { week_of: WEEK });
    const allowed = new Set(dishPool(h, cat).map((d) => d.id));
    for (const d of r.week.days)
      for (const m of Object.values(d.meals)) {
        expect(allowed.has(m.dish_id), m.dish_id).toBe(true);
        if (effectiveDiet(h, d.date) === 'veg') expect(dish(m.dish_id).type, `${d.date} ${m.dish_id}`).toBe('veg');
      }
  });

  it.each(households)('%s: never repeats a sabzi within 3 days', (_, h) => {
    const r = planWeek(h, cat, { week_of: WEEK });
    const last = new Map<string, number>();
    r.week.days.forEach((d, i) => {
      for (const id of new Set(Object.values(d.meals).map((m) => m.dish_id))) {
        const isSabzi = dish(id).texture !== 'standalone' && dish(id).ingredients.some((x) => cat.ingredients.get(x.ingredient_id)!.food_group === 'vegetable')
          && !dish(id).ingredients.some((x) => ['pulse', 'paneer', 'egg', 'meat', 'fish'].includes(cat.ingredients.get(x.ingredient_id)!.food_group));
        if (!isSabzi) continue;
        if (last.has(id)) expect(i - last.get(id)!, `${id} on day ${i}`).toBeGreaterThan(SABZI_GAP_DAYS);
        last.set(id, i);
      }
    });
  });

  it.each(households)('%s: serves a different dish at every sitting of a day, one batch each', (_, h) => {
    const r = planWeek(h, cat, { week_of: WEEK });
    r.week.days.forEach((d, i) => {
      const ids = Object.values(d.meals).map((m) => m.dish_id);
      expect(new Set(ids).size, d.date).toBe(ids.length);
      expect(r.cooking[i]!.batches.every((b) => b.slots.length === 1)).toBe(true);
    });
  });

  it.each(households)('%s: serves paneer at most once a week', (_, h) => {
    const r = planWeek(h, cat, { week_of: WEEK });
    const paneer = r.week.days.flatMap((d) => Object.values(d.meals))
      .filter((m) => dish(m.dish_id).ingredients.some((x) => x.ingredient_id === 'paneer'));
    expect(paneer.length).toBeLessThanOrEqual(PANEER_SITTINGS_PER_WEEK);
  });

  it('rice-led households may eat rice at lunch and dinner; others at most once a day', () => {
    const south = planWeek(households[1]![1], cat, { week_of: WEEK });
    const riceDays = south.week.days.filter((d) => Object.values(d.meals).filter((m) => consumesRice(m, cat)).length > 1);
    expect(riceDays.length).toBeGreaterThan(0);
    for (const [, h] of [households[0]!, households[2]!]) {
      for (const d of planWeek(h, cat, { week_of: WEEK }).week.days)
        expect(Object.values(d.meals).filter((m) => consumesRice(m, cat)).length).toBeLessThanOrEqual(1);
    }
  });

  it('wheat-led households get rice rarely', () => {
    const r = planWeek(northVeg, cat, { week_of: WEEK });
    const riceMeals = r.week.days.flatMap((d) => Object.values(d.meals)).filter((m) => consumesRice(m, cat));
    expect(riceMeals.length).toBeLessThanOrEqual(2);
  });

  it('treats the budget as a ceiling and reports money left over as a positive result', () => {
    const r = planWeek(northVeg, cat, { week_of: WEEK });
    const b = r.budget;
    expect(b.ceiling_paise).toBe(1800_00 * 3);
    expect(b.status).toBe('within_budget');
    expect(b.under_budget_paise).toBe(b.ceiling_paise - b.total_paise);
    expect(b.over_budget_paise).toBe(0);
  });

  it('never picks dishes to use budget up: a bigger budget yields the same week', () => {
    const small = planWeek(northVeg, cat, { week_of: WEEK });
    const huge = planWeek({ ...northVeg, budget_per_person_weekly_paise: 20_000_00 }, cat, { week_of: WEEK });
    expect(huge.week).toEqual(small.week);
    expect(huge.budget.total_paise).toBe(small.budget.total_paise);
  });

  it('leans cheaper only when over the ceiling, and reports a miss it cannot fix', () => {
    const natural = planWeek(northVeg, cat, { week_of: WEEK }).budget.total_paise;
    const r = planWeek({ ...northVeg, budget_per_person_weekly_paise: 50_00 }, cat, { week_of: WEEK });
    expect(r.budget.status).toBe('over_budget');
    expect(r.budget.total_paise).toBeLessThanOrEqual(natural);
    expect(r.budget.over_budget_paise).toBe(r.budget.total_paise - r.budget.ceiling_paise);
    expect(r.budget.under_budget_paise).toBe(0);
  });

  it('rotates North Indian veg breakfasts instead of repeating paratha', () => {
    const r = planWeek(northVeg, cat, { week_of: WEEK });
    const breakfasts = r.week.days.map((d) => d.meals.breakfast!.dish_id);
    expect(new Set(breakfasts).size).toBeGreaterThanOrEqual(5);
    expect(r.warnings.filter((w) => w.code === 'thin_pool')).toEqual([]);
  });

  it('is deterministic for a seed and varies across seeds', () => {
    const a = planWeek(northVeg, cat, { week_of: WEEK, seed: 7 });
    const b = planWeek(northVeg, cat, { week_of: WEEK, seed: 7 });
    expect(a.week).toEqual(b.week);
    const others = [1, 2, 3, 4].map((s) => JSON.stringify(planWeek(northVeg, cat, { week_of: WEEK, seed: s }).week));
    expect(new Set(others).size).toBeGreaterThan(1);
  });
});

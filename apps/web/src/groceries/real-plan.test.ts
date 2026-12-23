import { cookingFor, groceryList, type Day, type Household } from '@mealapp/core';
import { dishes, ingredients } from '@mealapp/data';
import { describe, expect, it } from 'vitest';
import { catalogue, plannerSource as src } from '@/plan/planner-source';
import type { PlanState } from '@/plan/types';
import { buildGroceryList } from './build-list';
import { displayOf } from './catalog';
import { NO_PICKS, inCart, packText, packsOf, screenModel, storeSum, type Picks } from './compare';
import type { StoreQuote } from './store/types';
import type { GroceryList } from './types';

const household = (diet: Household['diet'], people: number, slots: Household['slots'] = ['breakfast', 'lunch', 'snack', 'dinner']): Household => ({
  id: 't', wa_number: '', members: Array.from({ length: people }, () => 'medium' as const), slots, diet, cuisines: [],
  budget_per_person_weekly_paise: 175000,
});
const all = (l: GroceryList) => [...l.items, ...l.basics];

/** A store selling every item at the dataset's price, with no fees. */
const seedQuote = (l: GroceryList): StoreQuote => ({
  store: 'swiggy', checked_at: '', delivery_mins: 10, unavailable: [],
  prices: Object.fromEntries(all(l).map((i) => [i.id, i.packs * i.seed_pack_paise!])),
  fees: { handling_paise: 0, delivery_paise: 0, free_delivery_from_paise: 0 },
});
const everything = (l: GroceryList): Picks => ({ ...NO_PICKS, basics: Object.fromEntries(l.basics.map((b) => [b.id, true as const])) });

/** The list buys exactly what the plan costs: same ingredients, same amounts, and the same money for the week. */
function agrees(state: PlanState) {
  const l = buildGroceryList(state, state.household);
  const days = state.week.days.map((d, i): Day => ({ ...d, meals: Object.fromEntries(Object.entries(d.meals).filter(([slot]) => !state.skipped[`${i}:${slot}` as `${number}:${'lunch'}`])) }));
  const core = groceryList(days.map((d) => cookingFor(d, state.household, catalogue)), catalogue);
  expect(all(l).map((i) => i.id).sort()).toEqual(core.lines.map((x) => x.ingredient_id).sort());
  for (const x of core.lines) expect(all(l).find((i) => i.id === x.ingredient_id)!.need, x.ingredient_id).toBeCloseTo(x.qty, 6);
  const picks = everything(l);
  expect(Math.abs(storeSum(seedQuote(l), inCart(l, picks), picks).week - src.total(state))).toBeLessThanOrEqual(all(l).length);
}

describe('the list for the real planner’s weeks', () => {
  it.each([
    ['veg, one person', household('veg', 1)],
    ['veg, three', household('veg', 3)],
    ['egg, two', household('egg', 2)],
    ['non-veg, five', household('nonveg', 5)],
    ['dinner only', household('veg', 2, ['dinner'])],
  ])('matches the plan’s amounts and cost: %s', (_, h) => {
    let state = src.makePlan(h, '2026-12-28');
    agrees(state);
    const first = src.dayDishes(state, 0).main;
    state = src.skipMeal(state, 0, first).state;
    state = src.shuffleDay(state, 1).state;
    agrees(state);
  });

  it('compares the week’s share with the budget, not a month of staples', () => {
    const state = src.makePlan(household('veg', 1), '2026-12-28');
    const l = buildGroceryList(state, state.household);
    const m = screenModel({
      list: l, picks: NO_PICKS, stores: [{ id: 'swiggy', name: 'Instamart' }], quotes: new Map([['swiggy', { status: 'ok', quote: seedQuote(l) }]]),
      selected: 'swiggy', budget_paise: 175000, firstLoadDone: true,
    });
    expect(m.total).toBeGreaterThan(175000); // whole bags of atta, rice and dal
    expect(m.share).toMatch(/^₹[\d,]+ is for this week$/);
    expect(m.calm).toMatch(/under budget$/);
  });

  it('counts an extra bag of a staple in the total, but not in this week’s share', () => {
    const state = src.makePlan(household('veg', 3), '2026-12-28');
    const l = buildGroceryList(state, state.household);
    const one = storeSum(seedQuote(l), l.items, NO_PICKS);
    const two = storeSum(seedQuote(l), l.items, { ...NO_PICKS, qty: { atta: 2 } });
    expect(two.total).toBeGreaterThan(one.total);
    expect(two.week).toBe(one.week);
  });

  it('goes up and down a pack at a time, in words, price and total', () => {
    const state = src.makePlan(household('veg', 3), '2026-12-28');
    const l = buildGroceryList(state, state.household);
    const i = l.items.find((x) => x.packs > 1 && x.week_share === 1)!;
    const q = seedQuote(l);
    const one = q.prices[i.id]! / i.packs;
    const base = storeSum(q, l.items, NO_PICKS).goods;
    expect(storeSum(q, l.items, { ...NO_PICKS, extra: { [i.id]: 1 } }).goods - base).toBe(one);
    expect(storeSum(q, l.items, { ...NO_PICKS, extra: { [i.id]: -1 } }).goods - base).toBe(-one);
    expect(packsOf({ ...NO_PICKS, extra: { [i.id]: -99 } }, i)).toBe(1); // the plan changed and now needs fewer
    expect(packText(i, i.packs + 1).en).not.toBe(i.pack_label);
  });

  it('has a plain name for every ingredient any dish can bring', () => {
    const used = new Set(dishes.flatMap((d) => d.ingredients.map((x) => x.ingredient_id)));
    for (const i of ingredients.filter((x) => used.has(x.id))) {
      const d = displayOf(i);
      expect(d.name, i.id).not.toMatch(/\(/);
      expect(d.name_hi, i.id).toMatch(/[\u0900-\u097F]/);
    }
  });
});

import { buildCatalogue, cookingFor, type Household } from '@mealapp/core';
import { describe, expect, it } from 'vitest';
import { MOCK_HOUSEHOLD as household, mockInitialState } from '@/plan/mock-data';
import { mockPlanSource as planSource } from '@/plan/mock-source';
import type { PlanState } from '@/plan/types';
import { CATALOGUE, buildGroceryList as build, leftoverNote, type ListOptions } from './build-list';
import { compareNeeds } from './needs';
import { NO_PICKS, allBought, cheapest, inCart, liveCount, rowModel, screenModel, stepOf, storeSum, sumsFor, type Picks, type QuoteState } from './compare';
import { REFERENCE_LIST } from './reference-list';
import { shareRows, shareUrl } from './share';
import { initialState, reducer, type GroceryState } from './state';
import { ALL_STORES } from './store/config';
import { MOCK_STORES, createMockProvider } from './store/mock';
import type { StoreId, StoreQuote } from './store/types';
import type { GroceryList } from './types';

// The design's fixed week. real-plan.test.ts runs the list on the real planner's weeks.
const week = mockInitialState();
const buildGroceryList = (p: PlanState, h: Parameters<typeof build>[1], cat = CATALOGUE, opts?: ListOptions) => build(p, h, cat, opts);
const list = buildGroceryList(week, household);
const item = (l: GroceryList, id: string) => [...l.items, ...l.basics].find((i) => i.id === id);
const STORES = ALL_STORES.map((id) => ({ id, name: MOCK_STORES[id].name }));

async function quotesFor(l: GroceryList, fail: StoreId[] = []): Promise<Map<StoreId, QuoteState>> {
  const items = [...l.items, ...l.basics].map((i) => ({ id: i.id, name: i.name, unit: i.unit, pack_size: i.pack_size, packs: i.packs, seed_pack_paise: i.seed_pack_paise }));
  const m = new Map<StoreId, QuoteState>();
  for (const id of ALL_STORES) {
    const p = createMockProvider(id, { latency: 0, fail: new Set(fail) });
    m.set(id, await p.getQuote(items).then((quote): QuoteState => ({ status: 'ok', quote }), (): QuoteState => ({ status: 'error' })));
  }
  return m;
}

const totals = (l: GroceryList, q: Map<StoreId, QuoteState>, p: Picks) => {
  const s = sumsFor(q, inCart(l, p), p);
  return ALL_STORES.map((id) => s.get(id)!.total / 100);
};
const off = (...ids: string[]): Picks => ({ ...NO_PICKS, off: Object.fromEntries(ids.map((k) => [`ref:${k}`, true as const])) });

describe('the list comes from the plan', () => {
  it('builds the default week, every line in whole packs', () => {
    expect(list.label).toBe('28 Dec to 3 Jan');
    for (const id of ['potato', 'onion', 'methi-leaves', 'mustard-greens', 'atta', 'rice', 'toor-dal', 'rajma', 'paneer']) expect(item(list, id), id).toBeDefined();
    for (const i of [...list.items, ...list.basics]) {
      expect(Number.isInteger(i.packs) && i.packs >= 1).toBe(true);
      expect(i.packs * i.pack_size).toBeGreaterThanOrEqual(i.need - 1e-6);
      expect((i.packs - 1) * i.pack_size).toBeLessThan(i.need);
    }
    // Oil, salt and masalas are basics, not list rows.
    expect(list.basics.map((b) => b.id)).toEqual(expect.arrayContaining(['oil', 'salt', 'turmeric']));
    expect(list.items.some((i) => i.section === 'basic')).toBe(false);
  });

  it('adds the same ingredient up across dishes and keeps the dishes and days', () => {
    const cauli = item(list, 'cauliflower')!;
    expect(cauli.uses).toBe('gobhi paratha on Monday and aloo gobi on Wednesday');
    // Potatoes: aloo methi (lunch and dinner), kanda poha, aloo gobi, poori sabzi, aloo paratha.
    expect(item(list, 'potato')!.need).toBeGreaterThan(1000);
  });

  it('changes when a dish is swapped on /plan', () => {
    const swapped = planSource.applySwap(week, 0, 'sabzi', 'gajar-matar').state; // Monday's aloo methi → gajar matar
    const after = buildGroceryList(swapped, household);
    expect(item(after, 'methi-leaves')).toBeUndefined();
    expect(item(after, 'carrot')!.need).toBeGreaterThan(item(list, 'carrot')!.need);
    expect(item(after, 'potato')!.need).toBeLessThan(item(list, 'potato')!.need);
    expect(item(after, 'carrot')!.uses).toContain('gajar matar, Monday lunch and dinner');
  });

  it('changes when a meal is skipped, and is back after undo', () => {
    const skipped = planSource.skipMeal(week, 6, 'lunch').state; // Sunday's sarson ka saag
    expect(item(buildGroceryList(skipped, household), 'mustard-greens')).toBeUndefined();
    const restored = planSource.restoreMeal(skipped, 6, 'lunch').state;
    expect(buildGroceryList(restored, household)).toEqual(list);
  });

  it('buys a lunch sabzi carried to dinner once, for both meals', () => {
    // Monday: aloo methi at lunch, the same batch at dinner. Without the dinner, half the methi.
    const lunchOnly = buildGroceryList(planSource.skipMeal(week, 0, 'dinner').state, household);
    const both = item(list, 'methi-leaves')!;
    expect(both.need).toBeCloseTo(item(lunchOnly, 'methi-leaves')!.need * 2, 6);
    expect(both.uses).toBe('aloo methi, Monday lunch and dinner');
    // One batch in core: a carried sabzi is a single batch serving two sittings, never two batches.
    const h: Household = { id: 't', wa_number: '', members: [...household.members], slots: ['lunch', 'dinner'], budget_per_person_weekly_paise: 0, cuisines: [], diet: 'veg' };
    const monday = cookingFor(week.week.days[0]!, h, CATALOGUE);
    expect(monday.batches.filter((b) => b.dish_id === 'methi-aloo')).toHaveLength(1);
    expect(monday.batches.find((b) => b.dish_id === 'methi-aloo')!.slots).toEqual(['lunch', 'dinner']);
  });

  it('buys nothing for the leftovers night', () => {
    expect(week.week.days[6]!.meals.dinner?.shape).toBe('leftovers');
    expect(buildGroceryList(planSource.skipMeal(week, 6, 'dinner').state, household)).toEqual(list);
  });

  it('scales with the household', () => {
    const one = buildGroceryList(week, { members: ['large'] });
    expect(item(one, 'rice')!.need).toBeLessThan(item(list, 'rice')!.need);
  });

  it('rounds up to real pack sizes and says what is left only from the pack size', () => {
    const atta = item(list, 'atta')!;
    expect(atta.pack_size).toBe(5000);
    expect(atta.packs).toBe(1);
    expect(atta.pack_label).toBe('5 kg');
    expect(item(list, 'curd')!.pack_label).toMatch(/^\d+ tubs of 400 g$/);
    const atta5 = CATALOGUE.ingredients.get('atta')!;
    expect(leftoverNote(3000, 1, 5000, atta5)).toBe('About 2 kg left for next week.');
    expect(leftoverNote(4500, 1, 5000, atta5)).toBe('About 500 g left for next week.');
    expect(leftoverNote(2000, 1, 5000, atta5)).toBe('Enough for next week too.');
    expect(leftoverNote(4990, 1, 5000, atta5)).toBe('');
    // Perishables don't keep for next week: no leftover note, whatever the pack.
    expect(leftoverNote(100, 1, 1000, CATALOGUE.ingredients.get('tomato')!)).toBe('');
  });

  it('works on a catalogue without placeholders (unknown dishes are skipped, not thrown)', () => {
    const bare = buildCatalogue([...CATALOGUE.dishes.values()].filter((d) => d.id !== 'poori-sabzi'), [...CATALOGUE.bases.values()], [...CATALOGUE.ingredients.values()], [...CATALOGUE.prices.values()], [...CATALOGUE.accompaniments.values()]);
    expect(() => buildGroceryList(week, household, bare)).not.toThrow();
  });
});

describe('comparing apps (the design list and prices)', () => {
  it('reproduces the design totals, fees included', async () => {
    const q = await quotesFor(REFERENCE_LIST);
    expect(totals(REFERENCE_LIST, q, NO_PICKS)).toEqual([3357, 3563, 3325]);
    expect(totals(REFERENCE_LIST, q, off('onion'))).toEqual([3255, 3455, 3239]);
    expect(totals(REFERENCE_LIST, q, off('atta', 'rice'))).toEqual([2899, 3074, 2832]);
    expect(totals(REFERENCE_LIST, q, { ...off('atta', 'rice'), basics: { 'ref:oil': true } })).toEqual([3057, 3238, 2995]);
  });

  it('never lets an app missing items win on price', async () => {
    const q = await quotesFor(REFERENCE_LIST);
    const sums = sumsFor(q, inCart(REFERENCE_LIST, NO_PICKS), NO_PICKS);
    expect(sums.get('zepto')!.total).toBeLessThan(sums.get('swiggy')!.total);
    expect(sums.get('zepto')!.missing.map((i) => i.name)).toEqual(['Sarson']);
    expect(cheapest(sums, ALL_STORES)).toBe('swiggy');
    const m = screenModel({ list: REFERENCE_LIST, picks: NO_PICKS, stores: STORES, quotes: q, selected: 'swiggy', budget_paise: 540000, people: 3, firstLoadDone: true });
    expect(m.head).toBe('Your groceries are ready');
    expect(m.sub).toBe('Everything for the week, for 3 people.');
    expect(m.cards.map((c) => c.tag)).toEqual(['Best price', 'All items', '1 missing']);
    // Worked out for the order's record, against the app with the same list. Never shown.
    expect([m.saving_paise, m.saving_vs]).toEqual([20600, 'blinkit']);
  });

  it('changes the cheapest app after unticking, but doesn’t switch by itself', async () => {
    const q = await quotesFor(REFERENCE_LIST);
    const picks = off('sarson', 'atta', 'rice', 'moong', 'toor');
    const m = screenModel({ list: REFERENCE_LIST, picks, stores: STORES, quotes: q, selected: 'swiggy', budget_paise: 540000, people: 3, firstLoadDone: true });
    expect(m.best).toBe('zepto');
    expect(m.sel).toBe('swiggy');
    expect(m.cards.map((c) => c.tag)).toEqual(['All items', 'All items', 'Best price']);
    expect(m.saving_paise).toBe(0);
  });

  it('says what the picked app doesn’t have', async () => {
    const q = await quotesFor(REFERENCE_LIST);
    const m = screenModel({ list: REFERENCE_LIST, picks: NO_PICKS, stores: STORES, quotes: q, selected: 'zepto', budget_paise: 540000, people: 3, firstLoadDone: true });
    expect(m.sub).toBe('Zepto doesn’t have sarson.');
    expect(m.cards.map((c) => c.tag)).toEqual(['Best price', 'All items', '1 missing']);
    expect([m.saving_paise, m.saving_vs]).toEqual([0, null]);
  });

  it('says nothing about money within the budget, and warns once over it', async () => {
    const q = await quotesFor(REFERENCE_LIST);
    const at = (budget_paise: number) => screenModel({ list: REFERENCE_LIST, picks: NO_PICKS, stores: STORES, quotes: q, selected: 'swiggy', budget_paise, people: 3, firstLoadDone: true });
    const week = at(540000).me!.week;
    expect(at(week).over).toBe('');
    expect(at(week - 100).over).toBe('A little over your weekly budget');
    expect(at(Math.floor(week / 1.2)).over).toBe('Over your weekly budget');
    expect(JSON.stringify({ ...at(week - 100), me: null })).not.toContain('₹');
  });

  it('takes veg out for the sabziwala and puts it back as it was', async () => {
    const q = await quotesFor(REFERENCE_LIST);
    let s: GroceryState = initialState({ picks: NO_PICKS, store: 'swiggy' });
    s = reducer(s, { type: 'toggle', id: 'ref:onion' });
    s = reducer(s, { type: 'plus', id: 'ref:potato', by: 1 });
    const before = totals(REFERENCE_LIST, q, s.picks);
    s = reducer(s, { type: 'toLocal' });
    // Every veg row is out, so the onion and potato changes no longer count.
    expect(totals(REFERENCE_LIST, q, s.picks)).toEqual([2363, 2486, 2483]);
    expect(totals(REFERENCE_LIST, q, { ...NO_PICKS, local: true })).toEqual([2363, 2486, 2483]);
    expect(inCart(REFERENCE_LIST, s.picks).some((i) => i.section === 'veg')).toBe(false);
    s = reducer(s, { type: 'unlocal' });
    expect(totals(REFERENCE_LIST, q, s.picks)).toEqual(before);
    expect(s.picks.off['ref:onion']).toBe(true);
    expect(s.picks.extra?.['ref:potato']).toBe(1);
  });

  it('adds handling, and delivery under ₹199 of goods', async () => {
    const q = (await quotesFor(REFERENCE_LIST)).get('swiggy') as { status: 'ok'; quote: StoreQuote };
    const pick = (ids: string[]) => REFERENCE_LIST.items.filter((i) => ids.includes(i.id));
    expect(storeSum(q.quote, pick(['ref:potato']), NO_PICKS)).toMatchObject({ goods: 9400, fees: 1200 + 3000, total: 13600, free: false });
    expect(storeSum(q.quote, pick(['ref:potato', 'ref:onion']), NO_PICKS)).toMatchObject({ goods: 19600, total: 23800, free: false });
    expect(storeSum(q.quote, pick(['ref:potato', 'ref:onion', 'ref:tomato']), NO_PICKS)).toMatchObject({ goods: 28400, fees: 1200, total: 29600, free: true });
    expect(storeSum(q.quote, [], NO_PICKS)).toMatchObject({ goods: 0, fees: 0, total: 0 });
  });

  it('shows the empty message and disables the order button when nothing is ticked', async () => {
    const q = await quotesFor(REFERENCE_LIST);
    const picks: Picks = { ...NO_PICKS, off: Object.fromEntries(REFERENCE_LIST.items.map((i) => [i.id, true as const])) };
    const m = screenModel({ list: REFERENCE_LIST, picks, stores: STORES, quotes: q, selected: 'swiggy', budget_paise: 540000, people: 3, firstLoadDone: true });
    expect(m.head).toBe('Nothing to buy');
    expect(m.canOrder).toBe(false);
    expect(m.me!.total).toBe(0);
    expect(m.cards.map((c) => c.tag)).toEqual(['14 min', '11 min', '9 min']);
  });

  it('keeps working when one app fails, and offers a retry when all do', async () => {
    const one = await quotesFor(REFERENCE_LIST, ['blinkit']);
    const m = screenModel({ list: REFERENCE_LIST, picks: NO_PICKS, stores: STORES, quotes: one, selected: 'swiggy', budget_paise: 540000, people: 3, firstLoadDone: true });
    expect(m.cards.find((c) => c.id === 'blinkit')!.tag).toBe('Couldn’t check');
    expect(m.head).toBe('Your groceries are ready');
    expect(m.sub).toBe('Couldn’t check Blinkit. Tap a card to try again.');
    expect(m.canOrder).toBe(true);
    const all = await quotesFor(REFERENCE_LIST, [...ALL_STORES]);
    const n = screenModel({ list: REFERENCE_LIST, picks: NO_PICKS, stores: STORES, quotes: all, selected: null, budget_paise: 540000, people: 3, firstLoadDone: false });
    expect(n.head).toBe('Couldn’t check prices');
    expect(n.orderText).toBe('Try again');
    expect(n.canOrder).toBe(true);
  });

  it('works with one or two apps', async () => {
    const q = await quotesFor(REFERENCE_LIST);
    const solo = screenModel({ list: REFERENCE_LIST, picks: NO_PICKS, stores: STORES.slice(0, 1), quotes: new Map([['swiggy', q.get('swiggy')!]]), selected: null, budget_paise: 540000, people: 3, firstLoadDone: false });
    expect(solo.head).toBe('Your groceries are ready');
    expect(solo.cards).toHaveLength(1);
    expect(solo.cards[0]!.cheap).toBe(false);
    const two = screenModel({ list: REFERENCE_LIST, picks: NO_PICKS, stores: STORES.slice(0, 2), quotes: new Map([['swiggy', q.get('swiggy')!], ['blinkit', q.get('blinkit')!]]), selected: 'swiggy', budget_paise: 540000, people: 3, firstLoadDone: true });
    expect(two.cards.map((c) => c.tag)).toEqual(['Best price', 'All items']);
  });

  it('says on the row what the picked app doesn’t sell', async () => {
    const q = await quotesFor(REFERENCE_LIST);
    const potato = rowModel(REFERENCE_LIST.items.find((i) => i.id === 'ref:potato')!, NO_PICKS, STORES, q, 'swiggy');
    expect([potato.missing, potato.meta]).toEqual([false, '3 kg']);
    const sarson = rowModel(REFERENCE_LIST.items.find((i) => i.id === 'ref:sarson')!, NO_PICKS, STORES, q, 'zepto');
    expect([sarson.missing, sarson.meta]).toEqual([true, 'Not on Zepto']);
  });
});

describe('the screen state', () => {
  const settle = async (s: GroceryState, l: GroceryList, sig = 's1') => {
    const q = await quotesFor(l);
    for (const id of ALL_STORES) s = reducer(s, { type: 'quote', sig, store: id, state: q.get(id)!, list: l, order: ALL_STORES });
    return s;
  };

  it('selects the cheapest app on first load, then never switches by itself', async () => {
    let s = await settle(initialState({ picks: NO_PICKS, store: null }), REFERENCE_LIST);
    expect(s.store).toBe('swiggy');
    for (const k of ['sarson', 'atta', 'rice', 'moong', 'toor']) s = reducer(s, { type: 'toggle', id: `ref:${k}` });
    s = await settle(s, REFERENCE_LIST, 's2'); // even with fresh prices for a changed list
    expect(s.store).toBe('swiggy');
    s = reducer(s, { type: 'pick', store: 'zepto' });
    expect(s.store).toBe('zepto');
  });

  it('keeps a saved app on first load', async () => {
    const s = await settle(initialState({ picks: NO_PICKS, store: 'blinkit' }), REFERENCE_LIST);
    expect(s.store).toBe('blinkit');
  });

  it('opens one row at a time; going below one unticks it', () => {
    let s = initialState({ picks: NO_PICKS, store: 'swiggy' });
    s = reducer(s, { type: 'more', id: 'ref:potato' });
    s = reducer(s, { type: 'more', id: 'ref:onion' });
    expect(s.open).toBe('ref:onion');
    s = reducer(s, { type: 'plus', id: 'ref:onion', by: 1 });
    s = reducer(s, { type: 'items', ids: ['ref:onion'] });
    expect(s.picks.extra?.['ref:onion']).toBe(1);
    // Changing amounts from the open cart leaves it open.
    expect(reducer(s, { type: 'less', id: 'ref:onion', by: 1 }).sheet).toEqual({ type: 'items', ids: ['ref:onion'] });
    s = reducer(s, { type: 'less', id: 'ref:onion', by: 1 });
    expect(s.picks.extra).toEqual({});
    s = reducer(s, { type: 'less', id: 'ref:onion', by: 0 });
    expect(s.picks.off['ref:onion']).toBe(true);
    expect(s.open).toBeNull();
  });

  it('starts basics unticked, and a tap adds one to the cart', () => {
    expect(inCart(REFERENCE_LIST, NO_PICKS).some((i) => i.section === 'basic')).toBe(false);
    const s = reducer(initialState({ picks: NO_PICKS, store: 'swiggy' }), { type: 'basic', id: 'ref:oil' });
    expect(inCart(REFERENCE_LIST, s.picks).map((i) => i.id)).toContain('ref:oil');
  });

  it('marks an item that runs out while the cart fills as missing at that app', async () => {
    let s = await settle(initialState({ picks: NO_PICKS, store: 'swiggy' }), REFERENCE_LIST);
    s = reducer(s, { type: 'order', store: 'swiggy', items: ['ref:paneer', 'ref:milk'] });
    s = reducer(s, { type: 'fillItem', run: s.runSeq, event: { id: 'ref:paneer', status: 'out_of_stock' } });
    s = reducer(s, { type: 'fillItem', run: s.runSeq, event: { id: 'ref:milk', status: 'added' } });
    expect(s.cart).toMatchObject({ added: ['ref:milk'], ranOut: ['ref:paneer'], done: 2 });
    const q = s.quotes.byStore.swiggy;
    expect(q?.status === 'ok' && q.quote.unavailable).toContain('ref:paneer');
    // Cancel: closing the sheet drops the run.
    expect(reducer(s, { type: 'closeSheet' }).cart).toBeNull();
  });
});

describe('sharing', () => {
  it('lists Hindi names and quantities, and opens wa.me with them as text', () => {
    const rows = shareRows(REFERENCE_LIST.items.slice(0, 2), { ...NO_PICKS, qty: { 'ref:onion': 2 } });
    expect(rows.map((r) => `${r.name} ${r.pack}`)).toEqual(['आलू 3 किलो', 'प्याज़ 2 x 3 किलो']);
    expect(decodeURIComponent(shareUrl(rows).split('text=')[1]!)).toBe('आलू: 3 किलो\nप्याज़: 2 x 3 किलो');
  });
});

describe('money is integer paise', () => {
  it('prices every line of the real list in whole rupees', async () => {
    const q = await quotesFor(list);
    for (const [, s] of q) {
      if (s.status !== 'ok') continue;
      for (const v of Object.values(s.quote.prices)) expect(Number.isInteger(v) && v % 100 === 0).toBe(true);
    }
    const plan: PlanState = week;
    expect(plan.week.days).toHaveLength(7);
  });
});

describe('opened from home after buying', () => {
  const all = Object.fromEntries(list.items.map((i) => [i.id, i.packs]));

  it('everything bought: nothing left to order', () => {
    const after = compareNeeds({ need: list, covered: { status: 'bought', bought: all, sent: {} }, baseline: null, days: week.week.days }).list;
    expect(after.items.every((i) => i.have)).toBe(true);
    expect(inCart(after, NO_PICKS)).toEqual([]);
    expect(allBought(after, NO_PICKS)).toBe(true);
    // Ticking something again, or a basic, brings ordering back.
    expect(allBought(after, { ...NO_PICKS, again: { [after.items[0]!.id]: true } })).toBe(false);
    expect(allBought(after, { ...NO_PICKS, basics: { [after.basics[0]!.id]: true } })).toBe(false);
  });

  it('some bought: only what is still needed is counted, compared and ordered', async () => {
    const some = { ...all };
    delete some.potato;
    delete some.onion;
    const after = compareNeeds({ need: list, covered: { status: 'bought', bought: some, sent: {} }, baseline: null, days: week.week.days }).list;
    expect(allBought(after, NO_PICKS)).toBe(false);
    expect(inCart(after, NO_PICKS).map((i) => i.id).sort()).toEqual(['onion', 'potato']);
    const q = await quotesFor(after);
    const m = screenModel({ list: after, picks: NO_PICKS, stores: STORES, quotes: q, selected: null, budget_paise: 540000, people: 3, firstLoadDone: true });
    expect(m.canOrder).toBe(true);
    expect(m.me!.count).toBe(2);
  });

  it('nothing bought yet is not "all bought"', () => {
    expect(allBought(list, NO_PICKS)).toBe(false);
  });
});

describe('live prices', () => {
  const swiggy = [{ id: 'swiggy' as const, name: 'Instamart' }];
  const [first, second] = list.items as [GroceryList['items'][number], GroceryList['items'][number]];
  const quote: StoreQuote = {
    store: 'swiggy', checked_at: '2026-12-24T10:00:00Z', delivery_mins: 12,
    prices: Object.fromEntries(list.items.filter((i) => i !== second).map((i) => [i.id, 5000])),
    lines: Object.fromEntries(list.items.filter((i) => i !== second).map((i) => [i.id, { spin_id: 's', sku_id: 'k', name: 'The product', pack: '500 g', count: 2 }])),
    unavailable: [second.id],
    fees: { handling_paise: 0, delivery_paise: 0, free_delivery_from_paise: 0 },
  };
  const model = (q: QuoteState, picks: Picks = NO_PICKS) =>
    screenModel({ list, picks, stores: swiggy, quotes: new Map([['swiggy', q]]), selected: null, budget_paise: 10_000_000, people: 3, firstLoadDone: true });

  it('shows no amount until the app is connected, and the button connects it', () => {
    const m = model({ status: 'connect' });
    expect([m.does, m.canOrder, m.total]).toEqual(['connect', true, '']);
    expect(m.cards.every((c) => c.price === '')).toBe(true);
    expect(model({ status: 'address', addresses: [] }).does).toBe('address');
    expect(model({ status: 'error' }).does).toBe('retry');
    // Turned away by Swiggy: the button still says order (it copies the list and opens Instamart), and no item is called missing.
    const r = model({ status: 'error', refused: true });
    expect([r.does, r.canOrder, r.me]).toEqual(['open', true, null]);
    expect(r.orderText).toBe('Order on Instamart');
    expect(r.sub).not.toContain('doesn’t have');
  });

  it('turned away: the list still drops into a cart, ours, with nothing sent to the app', () => {
    const s = reducer(initialState({ picks: NO_PICKS, store: 'swiggy' }), { type: 'order', store: 'swiggy', items: ['onion', 'milk'], ours: true });
    expect(s.sheet).toEqual({ type: 'cart' });
    // Not 'filling', which is what sends it.
    expect(s.cart).toMatchObject({ phase: 'ready', ours: true, added: ['onion', 'milk'], ranOut: [], result: null });
  });

  it('adds up what Instamart has, and shows no other app', () => {
    const m = model({ status: 'ok', quote });
    expect(m.does).toBe('order');
    expect(m.total).toBe(m.cards[0]!.price);
    expect(m.me!.goods).toBe((list.items.length - 1) * 5000);
    expect(m.cards).toHaveLength(1);
    expect(model({ status: 'ok', quote }, { ...NO_PICKS, off: { [first.id]: true } }).me!.goods).toBe((list.items.length - 2) * 5000);
  });

  it('names the product on each row, with its price for the amount asked for', () => {
    const q = new Map<StoreId, QuoteState>([['swiggy', { status: 'ok', quote }]]);
    const row = rowModel(first, { ...NO_PICKS, qty: { [first.id]: 2 } }, swiggy, q, 'swiggy');
    expect(row.price).toBe('₹100');
    expect(row).toMatchObject({ product: 'The product', meta: 'The product', pack: '4 x 500 g', short: '4 x 500 g', wait: false });
    expect(rowModel(first, NO_PICKS, swiggy, new Map([['swiggy', { status: 'loading' }]]), 'swiggy')).toMatchObject({ price: '', wait: true });
    expect(rowModel(second, NO_PICKS, swiggy, q, 'swiggy')).toMatchObject({ price: '', missing: true });
  });

  it('steps by the app’s own packs: every tap changes the cart, and the price with it', () => {
    const item = { ...first, packs: 5, pack_size: 200 };
    const kilo = { spin_id: 's', sku_id: 'k', name: 'A kilo', pack: '1 kg', count: 1 };
    expect([5, 6, 10, 11].map((n) => liveCount(kilo, item, n))).toEqual([1, 2, 2, 3]);
    expect(stepOf(item, 5, 1, kilo)).toBe(1);
    expect(stepOf(item, 6, 1, kilo)).toBe(5);
    expect(stepOf(item, 11, -1, kilo)).toBe(1);
    expect(stepOf(item, 5, -1, kilo)).toBe(0); // one pack of theirs left: struck out
    expect([stepOf(item, 2, -1), stepOf(item, 1, -1), stepOf(item, 1, 1)]).toEqual([1, 0, 1]);
    const at = (extra: number) => {
      const q = new Map<StoreId, QuoteState>([['swiggy', { status: 'ok', quote: { ...quote, prices: { [item.id]: 9900 }, lines: { [item.id]: kilo }, unavailable: [] } }]]);
      return rowModel(item, { ...NO_PICKS, extra: { [item.id]: extra } }, swiggy, q, 'swiggy');
    };
    expect([at(0).price, at(1).price, at(1).pack]).toEqual(['₹99', '₹198', '2 x 1 kg']);
  });

  it('never shows a sample price', async () => {
    const q = await quotesFor(list);
    const m = screenModel({ list, picks: NO_PICKS, stores: STORES, quotes: q, selected: null, budget_paise: 10_000_000, people: 3, firstLoadDone: true });
    expect([m.total, ...m.cards.map((c) => c.price)]).toEqual(['', '', '', '']);
    expect(rowModel(first, NO_PICKS, STORES, q, 'swiggy').price).toBe('');
  });
});

import { describe, expect, it, vi } from 'vitest';
import { mockPlanSource as src } from '@/plan/mock-source';
import { mockInitialState } from '@/plan/mock-data';
import { planFromToday } from '@/plan/from-today';
import { createAppStore, type AppStore } from './app-store';
import { DOC_KEY, V1_GROCERIES_KEY, V1_PLAN_KEY, emptyDoc, freshPlan, planOf, withPlan, type AppDoc } from './doc';

// The design's fixed week, through the mock source: these tests are about the app's own logic.
vi.mock('@/plan/source', async () => ({ planSource: (await import('@/plan/mock-source')).mockPlanSource }));

/** localStorage stand-in. `failWrite` throws on setItem of that key; `corrupt` returns junk when it is read. */
class FakeStorage implements Storage {
  map = new Map<string, string>();
  constructor(private opts: { failWrite?: string; corrupt?: string } = {}) {}
  get length() { return this.map.size; }
  clear() { this.map.clear(); }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
  getItem(k: string) {
    if (this.opts.corrupt === k && this.map.has(k)) return '{"v":2,"broken":';
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (this.opts.failWrite === k) throw new Error('QuotaExceededError');
    this.map.set(k, v);
  }
  removeItem(k: string) { this.map.delete(k); }
}

const freshFor = (weekOf: string) => mockInitialState(weekOf);
const THIS_MONDAY = '2026-12-21';
const storeOn = (s: Storage | null, weekOf = THIS_MONDAY): AppStore => createAppStore({ storage: () => s, weekOf: () => weekOf, freshFor });

/** What v1 actually saved after a user swapped Monday's sabzi, skipped Tuesday lunch and said "never" to bread upma. */
function v1Data() {
  let plan = mockInitialState('2026-12-28');
  plan = src.applySwap(plan, 0, 'sabzi', 'gajar-matar').state;
  plan = src.skipMeal(plan, 1, 'lunch').state;
  plan = src.neverSuggest(plan, 3, 'breakfast').state; // upma → bread upma? whichever is best fit
  const groceries = { week_of: '2026-12-28', picks: { off: { potato: true }, qty: { onion: 2 }, basics: { oil: true }, local: false }, store: 'zepto' };
  return { plan, planJson: JSON.stringify(plan), groceriesJson: JSON.stringify(groceries) };
}

describe('migrating v1', () => {
  it('moves a saved v1 week (28 Dec) onto this week, with its swaps, skips, never list and grocery ticks', () => {
    const { plan: v1, planJson, groceriesJson } = v1Data();
    const ls = new FakeStorage();
    ls.setItem(V1_PLAN_KEY, planJson);
    ls.setItem(V1_GROCERIES_KEY, groceriesJson);

    const doc = storeOn(ls).getDoc();
    const plan = planOf(doc)!;
    expect(plan.week.week_of).toBe(THIS_MONDAY);
    expect(plan.week.days.map((d) => d.date)).toEqual(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']);
    expect(src.dayDishes(plan, 0).sabzi?.id).toBe('gajar-matar');
    expect(src.dayDishes(plan, 0).dinner?.id).toBe('gajar-matar');
    expect(plan.skipped['1:lunch']).toBe(true);
    expect(plan.picks['0:sabzi']).toBe(true);
    expect(doc.never).toEqual(v1.never);
    expect(Object.keys(doc.never)).toHaveLength(1);
    expect(src.dayDishes(plan, 3).breakfast?.id).toBe(src.dayDishes(v1, 3).breakfast?.id);
    expect(doc.week.picks).toEqual({ off: { potato: true }, qty: { onion: 2 }, basics: { oil: true }, local: false });
    expect(doc.week.store).toBe('zepto');
    // Not reset, not "no plan": the same meals every day.
    for (let d = 0; d < 7; d++) expect(plan.week.days[d]!.meals).toEqual(v1.week.days[d]!.meals);
  });

  it('deletes the v1 keys only after v2 reads back valid, and a reload gives the same week', () => {
    const { planJson, groceriesJson } = v1Data();
    const ls = new FakeStorage();
    ls.setItem(V1_PLAN_KEY, planJson);
    ls.setItem(V1_GROCERIES_KEY, groceriesJson);
    const first = storeOn(ls).getDoc();
    expect(ls.getItem(V1_PLAN_KEY)).toBeNull();
    expect(ls.getItem(V1_GROCERIES_KEY)).toBeNull();
    expect(ls.getItem(DOC_KEY)).not.toBeNull();
    const again = storeOn(ls).getDoc(); // a refresh
    expect(again).toEqual(first);
  });

  it('keeps v1 and carries on in memory when v2 cannot be written', () => {
    const { planJson, groceriesJson } = v1Data();
    const ls = new FakeStorage({ failWrite: DOC_KEY });
    ls.setItem(V1_PLAN_KEY, planJson);
    ls.setItem(V1_GROCERIES_KEY, groceriesJson);
    const store = storeOn(ls);
    const doc = store.getDoc();
    expect(src.dayDishes(planOf(doc)!, 0).sabzi?.id).toBe('gajar-matar');
    expect(ls.getItem(V1_PLAN_KEY)).toBe(planJson);
    expect(ls.getItem(V1_GROCERIES_KEY)).toBe(groceriesJson);
    // Changes still work for the visit.
    store.update((d) => ({ ...d, ratings: { 'kanda-poha': 'love' } }));
    expect(store.getDoc().ratings).toEqual({ 'kanda-poha': 'love' });
  });

  it('keeps v1 when v2 reads back broken', () => {
    const { planJson, groceriesJson } = v1Data();
    const ls = new FakeStorage({ corrupt: DOC_KEY });
    ls.setItem(V1_PLAN_KEY, planJson);
    ls.setItem(V1_GROCERIES_KEY, groceriesJson);
    storeOn(ls).getDoc();
    expect(ls.getItem(V1_PLAN_KEY)).toBe(planJson);
    expect(ls.getItem(V1_GROCERIES_KEY)).toBe(groceriesJson);
  });

  it('with no storage at all, works in memory', () => {
    const store = storeOn(null);
    expect(store.getDoc().week.plan).toBeNull();
    store.update((d) => withPlan(d, freshFor(THIS_MONDAY)));
    expect(planOf(store.getDoc())?.week.week_of).toBe(THIS_MONDAY);
  });

  it('a v1 plan with a dish that no longer exists falls back to the fresh week, ticks kept', () => {
    const { plan, groceriesJson } = v1Data();
    const broken = JSON.stringify({ ...plan, week: { ...plan.week, days: plan.week.days.map((d, i) => (i === 2 ? { ...d, meals: { ...d.meals, breakfast: { shape: 'standalone', slot: 'breakfast', dish_id: 'gone' } } } : d)) } });
    const ls = new FakeStorage();
    ls.setItem(V1_PLAN_KEY, broken);
    ls.setItem(V1_GROCERIES_KEY, groceriesJson);
    const doc = storeOn(ls).getDoc();
    expect(planOf(doc)!.week.days[0]!.meals).toEqual(freshFor(THIS_MONDAY).week.days[0]!.meals);
    expect(doc.week.picks.off).toEqual({ potato: true });
  });

  it('ignores grocery ticks saved for a different week', () => {
    const { planJson } = v1Data();
    const ls = new FakeStorage();
    ls.setItem(V1_PLAN_KEY, planJson);
    ls.setItem(V1_GROCERIES_KEY, JSON.stringify({ week_of: '2026-12-07', picks: { off: { potato: true }, qty: {}, basics: {}, local: false }, store: null }));
    expect(storeOn(ls).getDoc().week.picks.off).toEqual({});
  });
});

describe('weeks', () => {
  const saved = (doc: AppDoc) => {
    const ls = new FakeStorage();
    ls.setItem(DOC_KEY, JSON.stringify(doc));
    return ls;
  };
  const lastWeek = (): AppDoc => {
    const d = withPlan(emptyDoc('2026-12-14'), freshFor('2026-12-14'));
    return {
      ...d,
      never: { 'kanda-poha': true },
      ratings: { 'aloo-gobi': 'love' },
      recipes: { 'moong-dal-khichdi': { dish_id: 'moong-dal-khichdi', serves: 4, ingredients: ['1 cup rice'], steps: ['Cook it.'], on: true, saved_at: '2026-12-15T10:00:00Z' } },
      week: { ...d.week, picks: { off: { potato: true }, qty: {}, basics: {}, local: false }, cooked: { '0:lunch': true } },
    };
  };

  it('the week after: a new plan, this week’s things reset, never / ratings / recipes kept', () => {
    const doc = storeOn(saved(lastWeek())).getDoc();
    expect(doc.week.week_of).toBe(THIS_MONDAY);
    expect(planOf(doc)?.week.week_of).toBe(THIS_MONDAY);
    expect(doc.week.picks.off).toEqual({});
    expect(doc.week.cooked).toEqual({});
    expect(doc.never).toEqual({ 'kanda-poha': true });
    expect(doc.ratings).toEqual({ 'aloo-gobi': 'love' });
    expect(Object.keys(doc.recipes)).toEqual(['moong-dal-khichdi']);
    // "Never" dishes are swapped out of the new week.
    const plan = planOf(doc)!;
    expect(plan.week.days.some((_, i) => src.dayDishes(plan, i).breakfast?.id === 'kanda-poha')).toBe(false);
  });

  it('after a break (two weeks on): no plan', () => {
    const doc = storeOn(saved(lastWeek()), '2026-12-28').getDoc();
    expect(doc.week.plan).toBeNull();
    expect(doc.ratings).toEqual({ 'aloo-gobi': 'love' });
  });

  it('a bad week part is replaced, the rest kept', () => {
    const d = lastWeek();
    const bad = { ...d, week: { ...d.week, week_of: THIS_MONDAY, picks: 'nope' } } as unknown as AppDoc;
    const doc = storeOn(saved(bad)).getDoc();
    expect(doc.never).toEqual({ 'kanda-poha': true });
    expect(doc.week.plan).not.toBeNull();
  });

  it('a recipe for a dish that no longer exists is dropped, others kept', () => {
    const d = lastWeek();
    const withGone = { ...d, recipes: { ...d.recipes, gone: { ...d.recipes['moong-dal-khichdi']!, dish_id: 'gone' } } };
    expect(Object.keys(storeOn(saved(withGone)).getDoc().recipes)).toEqual(['moong-dal-khichdi']);
  });

  it('freshPlan swaps out "never" dishes, keeping carried-forward dinners with their lunch', () => {
    const p = freshPlan(THIS_MONDAY, freshFor, { 'methi-aloo': true });
    const mon = src.dayDishes(p, 0);
    expect(mon.sabzi?.id).not.toBe('methi-aloo');
    expect(mon.carry).toBe(true);
    expect(mon.dinner?.id).toBe(mon.sabzi?.id);
  });
});

describe('undo only reverses its own change', () => {
  it('undoes straight away', () => {
    const store = storeOn(new FakeStorage());
    store.update((d) => withPlan(d, freshFor(THIS_MONDAY)));
    const t = store.update((d) => ({ ...d, ratings: { idli: 'love' } }));
    expect(store.canUndo(t)).toBe(true);
    expect(store.undo(t)).toBe(true);
    expect(store.getDoc().ratings).toEqual({});
  });

  it('after another change, Undo is gone and the other change stays', () => {
    const store = storeOn(new FakeStorage());
    const t = store.update((d) => ({ ...d, ratings: { idli: 'love' } }));
    store.update((d) => ({ ...d, week: { ...d.week, picks: { ...d.week.picks, off: { potato: true } } } }));
    expect(store.canUndo(t)).toBe(false);
    expect(store.undo(t)).toBe(false);
    expect(store.getDoc().ratings).toEqual({ idli: 'love' });
    expect(store.getDoc().week.picks.off).toEqual({ potato: true });
  });

  it('a no-op write is not a change', () => {
    const store = storeOn(new FakeStorage());
    const t = store.update((d) => ({ ...d, ratings: { idli: 'love' } }));
    expect(store.update((d) => d)).toBeNull();
    expect(store.canUndo(t)).toBe(true);
  });

  it('a change from another tab ends the Undo too', () => {
    const ls = new FakeStorage();
    const store = storeOn(ls);
    const t = store.update((d) => ({ ...d, ratings: { idli: 'love' } }));
    store.reload(); // what the storage event does
    expect(store.canUndo(t)).toBe(false);
  });
});

describe('planning from today', () => {
  const fresh = freshFor(THIS_MONDAY);
  it('Wednesday at 5 pm: Monday and Tuesday empty, Wednesday keeps snack and dinner, later days whole', () => {
    const p = planFromToday(fresh, 2, 17 * 60);
    expect(p.week.days[0]!.meals).toEqual({});
    expect(p.week.days[1]!.meals).toEqual({});
    expect(Object.keys(p.week.days[2]!.meals).sort()).toEqual(['dinner', 'snack']);
    expect(p.week.days[3]!.meals).toEqual(fresh.week.days[3]!.meals);
  });

  it('with tonight’s pick as Wednesday dinner', () => {
    const p = planFromToday(fresh, 2, 19 * 60, { dish_id: 'veg-pulao' });
    expect(src.dayDishes(p, 2).dinner?.id).toBe('veg-pulao');
    expect(p.picks['2:dinner']).toBe(true);
  });

  it('after 9:30 pm today is empty too', () => {
    expect(planFromToday(fresh, 2, 22 * 60).week.days[2]!.meals).toEqual({});
  });
});

describe('setup step (week.setup)', () => {
  const saved = (doc: unknown) => {
    const ls = new FakeStorage();
    ls.setItem(DOC_KEY, JSON.stringify(doc));
    return ls;
  };
  /** A v2 document saved before the setup step existed. */
  const legacy = (plan: boolean) => {
    const d = emptyDoc(THIS_MONDAY);
    const { setup: _, ...week } = { ...d.week, plan: plan ? freshFor(THIS_MONDAY) : null };
    void _;
    return { ...d, week };
  };

  it('a first-time household starts at the plan', () => {
    expect(storeOn(new FakeStorage()).getDoc().week.setup).toBe('plan');
  });

  it('people who already have a saved plan count as finished', () => {
    const doc = storeOn(saved(legacy(true))).getDoc();
    expect(doc.week.setup).toBe('done');
    expect(doc.week.plan).not.toBeNull();
  });

  it('a saved document with no plan and no step: not started (home offers to plan)', () => {
    expect(storeOn(saved(legacy(false))).getDoc().week.setup).toBeNull();
  });

  it('a v1 plan counts as finished too', () => {
    const ls = new FakeStorage();
    ls.setItem(V1_PLAN_KEY, v1Data().planJson);
    expect(storeOn(ls).getDoc().week.setup).toBe('done');
  });

  it('the step is saved and read back, so closing the app halfway loses nothing', () => {
    const ls = new FakeStorage();
    const a = storeOn(ls);
    a.update((d) => withPlan(d, freshFor(THIS_MONDAY)));
    expect(storeOn(ls).getDoc().week.setup).toBe('plan');
    a.update((d) => ({ ...d, week: { ...d.week, setup: 'done' } }));
    expect(storeOn(ls).getDoc().week.setup).toBe('done');
  });

  it('a week saved at the groceries, once a step of setup, is done: it opens on home', () => {
    const d = withPlan(emptyDoc(THIS_MONDAY), freshFor(THIS_MONDAY));
    const doc = storeOn(saved({ ...d, week: { ...d.week, setup: 'groceries' } })).getDoc();
    expect(doc.week.setup).toBe('done');
    expect(doc.week.plan).not.toBeNull();
  });

  it('a new week straight after the last starts setup again, at the new plan; after a break too, with the plan still to make', () => {
    const last = { ...withPlan(emptyDoc('2026-12-14'), freshFor('2026-12-14')) };
    last.week = { ...last.week, setup: 'done' };
    const next = storeOn(saved(last)).getDoc();
    expect(next.week.setup).toBe('plan');
    expect(next.week.plan).not.toBeNull();
    const later = storeOn(saved(last), '2026-12-28').getDoc();
    expect(later.week.setup).toBe('plan');
    expect(later.planned).toBe(true);
    expect(later.week.plan).toBeNull();
  });

  it('a bad step value falls back by whether there is a plan', () => {
    const d = withPlan(emptyDoc(THIS_MONDAY), freshFor(THIS_MONDAY));
    expect(storeOn(saved({ ...d, week: { ...d.week, setup: 'sideways' } })).getDoc().week.setup).toBe('done');
  });
});

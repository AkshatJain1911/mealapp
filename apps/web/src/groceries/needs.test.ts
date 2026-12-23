import { describe, expect, it, vi } from 'vitest';
import { confirmOrder, declineOrder, haveEverythingDoc, sendOrder } from '@/home/order';
import { mockPlanSource as src } from '@/plan/mock-source';
import { MOCK_HOUSEHOLD, mockInitialState } from '@/plan/mock-data';
import type { PlanState } from '@/plan/types';
import { createAppStore } from '@/store/app-store';
import { BACKUP_KEY, DOC_KEY, emptyDoc, withPlan, type AppDoc } from '@/store/doc';
import { compareNeeds, coveredOf, addedText } from './needs';
import { baselineNow, comparisonOf, needFor, withBaseline } from './week-need';

// The design's fixed week, through the mock source: these tests are about the app's own logic.
vi.mock('@/plan/source', async () => ({ planSource: (await import('@/plan/mock-source')).mockPlanSource }));

const WEEK = '2026-12-21';
const freshFor = (w: string) => mockInitialState(w);

/** A planned week as the store keeps it: plan in, baseline set (as normalise does on load). */
function planned(plan: PlanState = mockInitialState(WEEK)): AppDoc {
  return withBaseline(withPlan({ ...emptyDoc(WEEK), week: { ...emptyDoc(WEEK).week, setup: 'done' } }, plan));
}
const swap = (d: AppDoc, day: number, slot: 'sabzi' | 'dal' | 'dinner' | 'breakfast' | 'snack', id: string): AppDoc =>
  withPlan(d, src.applySwap(d.week.plan!, day, slot, id).state);
const allPacks = (d: AppDoc) => Object.fromEntries(needFor(d.week.plan!, d.recipes, d.week.addons).items.map((i) => [i.id, i.packs]));
const AT = '2026-12-21T10:00:00Z';

/** Buy the whole week (the main order, confirmed). */
function bought(d: AppDoc): AppDoc {
  const items = allPacks(d);
  const sent = sendOrder(d, { store: 'swiggy', items, missing: [], total_paise: 300000, at: AT, saving_paise: 4000 }, baselineNow(d));
  return confirmOrder(sent, AT);
}

describe('what the plan needs against what the household has', () => {
  it('a fresh week: nothing added or removed, everything to buy', () => {
    const c = comparisonOf(planned())!;
    expect(c.mode).toBe('before');
    expect(c.added).toEqual([]);
    expect(c.removed).toEqual([]);
    expect(c.toBuy.length).toBeGreaterThan(10);
  });

  it('before ordering: a swap names what it added and what it took out', () => {
    const d = planned();
    const before = new Set(comparisonOf(d)!.list.items.map((i) => i.id));
    const after = swap(d, 0, 'sabzi', 'gajar-matar');
    const c = comparisonOf(after)!;
    expect(c.added.length).toBeGreaterThan(0);
    for (const a of c.added) {
      if (a.added) expect(before.has(a.id)).toBe(false);
      expect(a.forText).toMatch(/Monday/);
    }
    expect(addedText(c.added)).not.toBe('');
    // Undo (the plan back) clears both.
    const back = withPlan(after, d.week.plan!);
    expect(comparisonOf(back)!.added).toEqual([]);
    expect(comparisonOf(back)!.removed).toEqual([]);
  });

  it('after buying: nothing left, then a swap leaves exactly the new items to buy, in real quantities', () => {
    const d = bought(planned());
    expect(comparisonOf(d)!.mode).toBe('after');
    expect(comparisonOf(d)!.toBuy).toEqual([]);
    const after = swap(d, 0, 'sabzi', 'gajar-matar');
    const c = comparisonOf(after)!;
    expect(c.toBuy.length).toBeGreaterThan(0);
    const had = d.week.order.bought;
    for (const i of c.toBuy) {
      // Only the part not already bought is asked for.
      const full = needFor(after.week.plan!, after.recipes, after.week.addons).items.find((x) => x.id === i.id)!;
      expect(i.need).toBeCloseTo(full.need - (had[i.id] ?? 0) * full.pack_size, 6);
      expect(i.packs).toBe(Math.max(1, Math.ceil(i.need / i.pack_size - 1e-9)));
    }
  });

  it('spare: bought for the plan and no longer needed, in whole packs; spoils vs keeps', () => {
    const d = bought(planned());
    const after = swap(d, 0, 'sabzi', 'gajar-matar');
    const c = comparisonOf(after)!;
    const now = needFor(after.week.plan!, after.recipes, after.week.addons);
    for (const s of c.spare) {
      const still = [...now.items, ...now.basics].find((x) => x.id === s.id)?.packs ?? 0;
      expect(s.packs).toBe((d.week.order.bought[s.id] ?? 0) - still);
      expect(s.packs).toBeGreaterThan(0);
    }
  });

  it('sent items count as covered only until the user answers, and are never spare', () => {
    const d = planned();
    const items = allPacks(d);
    const sent = sendOrder(d, { store: 'swiggy', items, missing: [], total_paise: 300000, at: AT, saving_paise: 4000 }, baselineNow(d));
    const c = comparisonOf(sent)!;
    expect(c.mode).toBe('after');
    expect(c.toBuy).toEqual([]);
    // A swap while the order is out: the sabzi's old vegetable is not called spare.
    expect(comparisonOf(swap(sent, 0, 'sabzi', 'gajar-matar'))!.spare).toEqual([]);
    // "Not yet": everything is back on the list, the app saving is not counted.
    const no = declineOrder(sent);
    expect(no.week.order.status).toBe('none');
    expect(comparisonOf(no)!.toBuy.length).toBe(c.list.items.length);
    expect(no.savings).toEqual([]);
  });

  it('the app saving is counted once, when the user confirms, with the number the screen showed', () => {
    const d = bought(planned());
    expect(d.savings).toHaveLength(1);
    expect(d.savings[0]).toMatchObject({ kind: 'app', paise: 4000, week_of: WEEK });
    // Confirming again changes nothing.
    expect(confirmOrder(d, AT).savings).toHaveLength(1);
  });

  it('a later order that does not go through leaves the main order bought', () => {
    const d = swap(bought(planned()), 0, 'sabzi', 'gajar-matar');
    const left = comparisonOf(d)!.toBuy;
    const extra = sendOrder(d, { store: 'zepto', items: Object.fromEntries(left.map((i) => [i.id, i.packs])), missing: [], total_paise: 9000, at: AT, kind: 'extra' }, null);
    expect(extra.week.order.sent?.kind).toBe('extra');
    expect(comparisonOf(extra)!.toBuy).toEqual([]);
    const no = declineOrder(extra);
    expect(no.week.order.status).toBe('bought');
    expect(no.week.order.bought).toEqual(d.week.order.bought);
    expect(no.week.order.history).toHaveLength(1);
    expect(comparisonOf(no)!.toBuy.map((i) => i.id)).toEqual(left.map((i) => i.id));
    // The baseline (what the main order was for) is untouched by an extra order.
    expect(no.week.baseline).toEqual(d.week.baseline);
  });

  it('a main order moves the baseline; "Not yet" puts the earlier one back', () => {
    const d = swap(planned(), 0, 'sabzi', 'gajar-matar');
    const was = d.week.baseline;
    const sent = sendOrder(d, { store: 'swiggy', items: allPacks(d), missing: [], total_paise: 1, at: AT }, baselineNow(d));
    expect(sent.week.baseline).not.toEqual(was);
    expect(declineOrder(sent).week.baseline).toEqual(was);
  });

  it('items left out of the main order because the household has them are covered, never to buy or spare', () => {
    const d = planned();
    const items = allPacks(d);
    const homeId = Object.keys(items)[0]!;
    const { [homeId]: had, ...rest } = items;
    const sent = sendOrder(d, { store: 'swiggy', items: rest, missing: [], total_paise: 1, at: AT, home: { [homeId]: had! } }, baselineNow(d));
    const yes = confirmOrder(sent, AT);
    expect(yes.week.order.home).toEqual({ [homeId]: had });
    const c = comparisonOf(yes)!;
    expect(c.toBuy).toEqual([]);
    expect(c.spare.some((s) => s.id === homeId)).toBe(false);
  });

  it('nothing left: the list is all "have"', () => {
    const d = bought(planned());
    const c = comparisonOf(d)!;
    expect(c.list.items.every((i) => i.have)).toBe(true);
  });

  it('"I have everything" before ordering sets the baseline from here', () => {
    const d = swap(planned(), 0, 'sabzi', 'gajar-matar');
    const all = haveEverythingDoc(d, allPacks(d), baselineNow(d));
    expect(all.week.baseline).toEqual(baselineNow(d));
    expect(comparisonOf(all)!.toBuy).toEqual([]);
  });

  it('a skipped meal needs nothing; restoring it brings the items back', () => {
    const d = bought(planned());
    const skipped = withPlan(d, src.skipMeal(d.week.plan!, 2, 'lunch').state);
    expect(comparisonOf(skipped)!.toBuy).toEqual([]);
    const back = withPlan(skipped, src.restoreMeal(skipped.week.plan!, 2, 'lunch').state);
    expect(comparisonOf(back)!.toBuy).toEqual([]);
  });

  it('compareNeeds with no baseline (a saved week from before) never invents added items', () => {
    const d = planned();
    const c = compareNeeds({ need: needFor(d.week.plan!, d.recipes, []), covered: coveredOf(d.week.order), baseline: null, days: d.week.plan!.week.days });
    expect(c.added).toEqual([]);
  });
});

// ─── Migration from the current saved version (v2) ──────────────────────────────────────────────

class FakeStorage implements Storage {
  map = new Map<string, string>();
  constructor(private opts: { failWrite?: string; mangleOn?: string } = {}) {}
  get length() { return this.map.size; }
  clear() { this.map.clear(); }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) {
    if (this.opts.failWrite === k) throw new Error('QuotaExceededError');
    // Simulates a write that doesn't read back as written.
    this.map.set(k, this.opts.mangleOn === k && !v.startsWith('{"v":2') ? v.replace('"v":4', '"v":4 ') : v);
  }
  removeItem(k: string) { this.map.delete(k); }
}

/**
 * A document exactly as the v2 app saved it: a swapped plan, ticks, a bought order, a rating and a
 * recipe. Plans had no household then.
 */
function v2Saved(): string {
  let plan = mockInitialState(WEEK);
  plan = src.applySwap(plan, 0, 'sabzi', 'gajar-matar').state;
  const { household: _, ...noHousehold } = plan;
  void _;
  plan = noHousehold as typeof plan;
  return JSON.stringify({
    v: 2,
    week: {
      week_of: WEEK, plan, picks: { off: { potato: true }, qty: { onion: 2 }, basics: { oil: true }, local: false }, store: 'zepto',
      order: { status: 'bought', sent: null, bought: { onion: 2, tomato: 1 }, missing: [] },
      cooked: { '0:lunch': true }, started: {}, out: {}, asked: {}, rated: {}, soaked: {}, need: null, tonight: null, setup: 'done',
    },
    never: { 'bread-upma': true }, ratings: { 'aloo-gobi': 'love' }, recipes: {},
  });
}

const storeOn = (ls: Storage) => createAppStore({ storage: () => ls, weekOf: () => WEEK, freshFor, normalise: withBaseline });

describe('upgrading saved v2 data', () => {
  it('keeps everything, adds the new fields, and removes the backup only after reading v4 back', () => {
    const ls = new FakeStorage();
    const old = v2Saved();
    ls.setItem(DOC_KEY, old);
    const doc = storeOn(ls).getDoc();
    const was = JSON.parse(old);
    expect(doc.v).toBe(4);
    // The plan is kept whole, now saying who it is for: the household the answers describe.
    expect(doc.week.plan).toEqual({ ...was.week.plan, household: MOCK_HOUSEHOLD });
    expect(doc.week.picks).toEqual(was.week.picks);
    expect(doc.week.order).toMatchObject({ ...was.week.order, history: [] });
    expect(doc.week.cooked).toEqual({ '0:lunch': true });
    expect(doc.never).toEqual(was.never);
    expect(doc.ratings).toEqual(was.ratings);
    expect(doc.savings).toEqual([]);
    expect(doc.week.addons).toEqual([]);
    // A plan without a baseline starts comparing from how it is now.
    expect(doc.week.baseline).not.toBeNull();
    expect(JSON.parse(ls.getItem(DOC_KEY)!).v).toBe(4);
    expect(ls.getItem(BACKUP_KEY)).toBeNull();
    // A refresh reads the same document.
    expect(storeOn(ls).getDoc()).toEqual(doc);
  });

  it('keeps the old data when the new version does not read back correctly', () => {
    const ls = new FakeStorage({ mangleOn: DOC_KEY });
    const old = v2Saved();
    ls.map.set(DOC_KEY, old);
    storeOn(ls).getDoc();
    expect(ls.getItem(BACKUP_KEY)).toBe(old);
  });

  it('never overwrites v2 when it cannot keep a copy first', () => {
    const ls = new FakeStorage({ failWrite: BACKUP_KEY });
    const old = v2Saved();
    ls.map.set(DOC_KEY, old);
    const doc = storeOn(ls).getDoc();
    expect(doc.v).toBe(4);
    expect(ls.getItem(DOC_KEY)).toBe(old);
  });

  it('a backup left behind is used on the next load, so nothing is lost', () => {
    const ls = new FakeStorage();
    const old = v2Saved();
    ls.map.set(BACKUP_KEY, old);
    ls.map.set(DOC_KEY, '{"v":3,"broken":');
    const doc = storeOn(ls).getDoc();
    expect(doc.week.plan).toEqual({ ...JSON.parse(old).week.plan, household: MOCK_HOUSEHOLD });
    expect(ls.getItem(BACKUP_KEY)).toBeNull();
  });
});

/** A document as the v3 app saved it (before plans carried a household): v2's, plus money saved, a just-me portion and a way of eating. */
function v3Saved(): string {
  const d = JSON.parse(v2Saved());
  d.v = 3;
  d.week.order.history = [];
  d.week.baseline = null;
  d.week.addons = [{ key: '0:lunch', dish_id: 'fish-curry', by: 'want' }];
  d.week.way = null;
  d.savings = [{ week_of: WEEK, kind: 'dinner', key: `${WEEK}|0:dinner`, dish_id: 'gajar-matar', paise: 24600, at: '2026-12-21T20:00:00.000Z' }];
  d.repeats = [{ id: 'r1', dish_id: 'fish-curry', who: 'me', weekday: 4 }];
  d.ways = [];
  return JSON.stringify(d);
}

describe('upgrading saved v3 data', () => {
  it('keeps everything, says who the plan is for, and removes the backup only after reading v4 back', () => {
    const ls = new FakeStorage();
    const old = v3Saved();
    ls.setItem(DOC_KEY, old);
    const doc = storeOn(ls).getDoc();
    const was = JSON.parse(old);
    expect(doc.v).toBe(4);
    expect(doc.week.plan).toEqual({ ...was.week.plan, household: MOCK_HOUSEHOLD });
    expect(doc.week.addons).toEqual(was.week.addons);
    expect(doc.savings).toEqual(was.savings);
    expect(doc.repeats).toEqual(was.repeats);
    expect(doc.week.order).toMatchObject(was.week.order);
    expect(doc.never).toEqual(was.never);
    expect(ls.getItem(BACKUP_KEY)).toBeNull();
    expect(storeOn(ls).getDoc()).toEqual(doc);
  });

  it('keeps the v3 text when v4 does not read back correctly, and tries again from it', () => {
    const ls = new FakeStorage({ mangleOn: DOC_KEY });
    const old = v3Saved();
    ls.map.set(DOC_KEY, old);
    storeOn(ls).getDoc();
    expect(ls.getItem(BACKUP_KEY)).toBe(old);
    // Next load, with storage working again: read from the copy, and only then let it go.
    const healthy = new FakeStorage();
    healthy.map.set(DOC_KEY, ls.map.get(DOC_KEY)!);
    healthy.map.set(BACKUP_KEY, old);
    const doc = storeOn(healthy).getDoc();
    expect(doc.week.addons).toEqual(JSON.parse(old).week.addons);
    expect(doc.savings).toEqual(JSON.parse(old).savings);
    expect(healthy.getItem(BACKUP_KEY)).toBeNull();
  });
});

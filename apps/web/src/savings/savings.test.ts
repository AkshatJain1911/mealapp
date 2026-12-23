import { describe, expect, it, vi } from 'vitest';
import { confirmOrder, sendOrder } from '@/home/order';
import { mockInitialState } from '@/plan/mock-data';
import { createAppStore } from '@/store/app-store';
import { emptyDoc, rollover, withPlan, type AppDoc } from '@/store/doc';
import { withBaseline } from '@/groceries/week-need';
import { ORDERING_PRICE } from './config';
import { dinnerCost, dinnerKey, dinnerSaving, earnDinner, orderingPrice, summary, unearnDinner } from './model';

// The design's fixed week, through the mock source: these tests are about the app's own logic.
vi.mock('@/plan/source', async () => ({ planSource: (await import('@/plan/mock-source')).mockPlanSource }));

const WEEK = '2026-12-21';
const NEXT = '2026-12-28';
const AT = '2026-12-21T20:00:00Z';
const freshFor = (w: string) => mockInitialState(w);
const planned = (): AppDoc => withBaseline(withPlan(emptyDoc(WEEK), mockInitialState(WEEK)));

describe('what ordering dinner in would cost (PLACEHOLDER table)', () => {
  it('by household size, then per extra person', () => {
    expect(orderingPrice(1)).toBe(ORDERING_PRICE.tier1.by_size[0]);
    expect(orderingPrice(3)).toBe(50000);
    expect(orderingPrice(6)).toBe(64000 + 2 * 13000);
    expect(orderingPrice(3, 'metro')).toBeGreaterThan(orderingPrice(3, 'other'));
  });
});

describe('a dinner saving', () => {
  it('is ordering price minus the dinner’s groceries, in whole rupees, never below 0', () => {
    const d = planned();
    const p = d.week.plan!;
    for (let day = 0; day < 6; day++) {
      const cost = dinnerCost(p, day, {}, []);
      expect(cost).toBeGreaterThan(0);
      const s = dinnerSaving(p, day, {}, [], 3);
      expect(s).toBe(Math.max(0, Math.round((50000 - cost) / 100) * 100));
      expect(s % 100).toBe(0);
    }
    // A household of one: ordering is cheap, a batch floor makes cooking dear. Still never negative.
    expect(dinnerSaving(p, 0, {}, [], 1)).toBeGreaterThanOrEqual(0);
  });

  it('a bigger dinner costs more to cook, so it saves less (the dish is real, not a flat figure)', () => {
    const p = planned().week.plan!;
    const costs = new Set([0, 1, 2, 3, 4, 5].map((day) => dinnerCost(p, day, {}, [])));
    expect(costs.size).toBeGreaterThan(1);
  });
});

describe('counting dinners', () => {
  it('counted once: finishing cooking mode, then answering "How was it?"', () => {
    const d = planned();
    const once = earnDinner(d, 2, 'khichdi', 41000, AT);
    const twice = earnDinner(once, 2, 'khichdi', 41000, AT);
    expect(twice.savings).toHaveLength(1);
    expect(twice.savings[0]).toMatchObject({ key: dinnerKey(WEEK, 2), kind: 'dinner', paise: 41000 });
    expect(summary(twice).week).toBe(41000);
  });

  it('eating out takes it away', () => {
    const d = earnDinner(planned(), 2, 'khichdi', 41000, AT);
    expect(unearnDinner(d, 2).savings).toEqual([]);
  });

  it('Undo takes it away with the change it came with', () => {
    const ls = new Map<string, string>();
    const storage = { getItem: (k: string) => ls.get(k) ?? null, setItem: (k: string, v: string) => void ls.set(k, v), removeItem: (k: string) => void ls.delete(k), clear: () => ls.clear(), key: () => null, length: 0 } as Storage;
    const store = createAppStore({ storage: () => storage, weekOf: () => WEEK, freshFor, normalise: withBaseline });
    store.update(() => planned());
    const t = store.update((d) => earnDinner({ ...d, week: { ...d.week, cooked: { '2:dinner': true } } }, 2, 'khichdi', 41000, AT));
    expect(summary(store.getDoc()).total).toBe(41000);
    expect(store.undo(t)).toBe(true);
    expect(summary(store.getDoc()).total).toBe(0);
  });

  it('nothing is counted at zero', () => {
    expect(earnDinner(planned(), 2, 'khichdi', 0, AT).savings).toEqual([]);
  });
});

describe('across weeks', () => {
  it('the total and history survive a new week; this week starts at 0; the amount stays as earned', () => {
    let d = earnDinner(planned(), 0, 'aloo-methi', 39000, AT);
    d = earnDinner(d, 2, 'khichdi', 41000, AT);
    const next = rollover(d, NEXT, freshFor, WEEK, true);
    const s = summary(next);
    expect(s.total).toBe(80000);
    expect(s.week).toBe(0);
    expect(s.weeks.map((w) => w.week_of)).toEqual([WEEK, NEXT]);
    expect(s.weeks[0]!.paise).toBe(80000);
    expect(next.savings).toEqual(d.savings);
  });

  it('the chart shows only weeks since the household started (1 to 4 bars)', () => {
    expect(summary(planned()).weeks).toHaveLength(1);
    const old = { ...planned(), savings: [{ week_of: '2026-10-05', kind: 'dinner' as const, key: '2026-10-05|1:dinner', paise: 30000, at: '2026-10-06T20:00:00Z' }] };
    const s = summary(old);
    expect(s.weeks).toHaveLength(4);
    expect(s.weeks[3]!.current).toBe(true);
    expect(s.since).toBe('October');
    expect(s.none).toBe(false);
  });

  it('an app saving counts once the order is confirmed, from the number the screen showed', () => {
    const d = planned();
    const sent = sendOrder(d, { store: 'swiggy', items: { onion: 1 }, missing: [], total_paise: 1000, at: AT, saving_paise: 2060, saving_vs: 'blinkit' }, null);
    expect(summary(sent).app.paise).toBe(0);
    const yes = confirmOrder(sent, AT);
    expect(summary(yes).app.paise).toBe(2060);
    expect(summary(yes).app.entries[0]).toMatchObject({ store: 'swiggy', vs: 'blinkit' });
  });
});

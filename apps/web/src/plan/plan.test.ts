import { describe, expect, it, vi } from 'vitest';
import { MOCK_HOUSEHOLD as household, mockInitialState } from './mock-data';
import { mockPlanSource as src } from './mock-source';
import { initialUi, reducer, type Action, type UiState } from './reducer';
import type { PlanState } from './types';
import { budgetLevel, budgetText, dinnerText, filterAlternatives, mealRows, soakFor, visibleFilters } from './view';

// The screen's logic is tested on the design's fixed week. The real planner has planner-source.test.ts.
vi.mock('./source', async () => ({ planSource: (await import('./mock-source')).mockPlanSource }));

const fresh = mockInitialState();
const MON = 0, TUE = 1, WED = 2, THU = 3, FRI = 4, SAT = 5;

const run = (s: UiState, ...actions: Action[]) => actions.reduce(reducer, s);
const ui = () => initialUi(fresh);

describe('the reference week', () => {
  it('totals ₹4,244 (as in the design), and speaks of money only over the budget', () => {
    expect(src.total(fresh)).toBe(424400);
    const at = (paise: number) => budgetLevel(fresh, { ...household, budget_per_person_weekly_paise: paise });
    expect([at(180000), at(141500), at(130000), at(120000)]).toEqual(['ok', 'ok', 'little', 'over']);
    expect(['ok', 'little', 'over'].map((l) => budgetText(l as 'ok'))).toEqual(['', 'A little over your weekly budget', 'Over your weekly budget']);
  });

  it('lists the design’s Monday sabzi alternatives, best fit first, with whole-week deltas', () => {
    const alts = src.getAlternatives(fresh, MON, 'sabzi');
    expect(alts.map((a) => [a.dish.name, a.delta_paise])).toEqual([
      ['Gajar matar', -800],
      ['Mooli ki sabzi', -5600],
      ['Jeera aloo', -4800],
      ['Beans aloo', 0],
      ['Aloo shimla mirch', 800],
    ]);
    const cur = src.currentDish(fresh, MON, 'sabzi')!;
    expect(visibleFilters(alts, cur, 'all')).toEqual(['all', 'quick', 'light']);
    // "Cheaper" only when the week is over its budget.
    expect(visibleFilters(alts, cur, 'all', null, true)).toEqual(['all', 'quick', 'light', 'cheap']);
  });
});

describe('linked leftover swap', () => {
  it('swapping a carried-forward lunch sabzi changes lunch and dinner, and says so', () => {
    const s = run(ui(), { type: 'openSwap', day: MON, slot: 'sabzi', returnFocus: '0:sabzi' }, { type: 'pick', dishId: 'gajar-matar' });
    const d = src.dayDishes(s.plan, MON);
    expect(d.sabzi?.id).toBe('gajar-matar');
    expect(d.dinner?.id).toBe('gajar-matar');
    expect(d.carry).toBe(true);
    expect(s.toast?.text).toBe('Changed for lunch and dinner');
    expect(s.sheet).toBeNull();
    expect(src.total(s.plan)).toBe(423600);
  });

  it('swapping only the dinner away from a dry sabzi on a rice day warns, with Undo', () => {
    const s = run(ui(), { type: 'openSwap', day: MON, slot: 'dinner', returnFocus: '0:dinner' }, { type: 'pick', dishId: 'veg-pulao' });
    expect(s.toast?.text).toBe('Aloo methi is now only for lunch. Dry sabzi with rice is better reused at dinner.');
    expect(s.toast?.undo).toBe(fresh);
    expect(src.dayDishes(s.plan, MON).sabzi?.id).toBe('methi-aloo');
    expect(src.dayDishes(s.plan, MON).carry).toBe(false);
  });

  it('a gravy carried forward (Tuesday soya) gets the plain toast', () => {
    const s = run(ui(), { type: 'goDay', day: TUE }, { type: 'openSwap', day: TUE, slot: 'dinner', returnFocus: '1:dinner' }, { type: 'pick', dishId: 'veg-pulao' });
    expect(s.toast?.text).toBe('Veg pulao it is');
  });
});

describe('whole-week price difference', () => {
  it('every delta is the re-totalled week minus the current week', () => {
    for (let day = 0; day < 7; day++) {
      for (const slot of ['breakfast', 'dal', 'sabzi', 'snack', 'dinner'] as const) {
        for (const a of src.getAlternatives(fresh, day, slot)) {
          const after = src.applySwap(fresh, day, slot, a.dish.id).state;
          expect(src.total(after) - src.total(fresh)).toBe(a.delta_paise);
        }
      }
    }
  });

  it('a carried-forward sabzi counts twice, a lunch-only one once', () => {
    const mon = src.getAlternatives(fresh, MON, 'sabzi').find((a) => a.dish.id === 'mooli-sabzi')!;
    // Aloo methi ₹88 → mooli ₹60 a sitting, eaten at lunch and dinner.
    expect(mon.delta_paise).toBe(-2 * 2800);
    const wed = src.getAlternatives(fresh, WED, 'sabzi').find((a) => a.dish.id === 'mooli-sabzi')!;
    // Aloo gobi ₹92 → mooli ₹60, lunch only (Wednesday dinner is khichdi).
    expect(wed.delta_paise).toBe(-3200);
  });
});

describe('skip and restore', () => {
  it('skipping lunch removes its cost; the row stays and the carried dinner is cooked fresh', () => {
    const s = run(ui(), { type: 'openSwap', day: MON, slot: 'dal', returnFocus: '0:dal' }, { type: 'skip' });
    // Dal tadka 92 + aloo methi 88 + rice 36 + dahi and salad 28.
    expect(src.total(fresh) - src.total(s.plan)).toBe(24400);
    expect(s.toast?.text).toBe('Taken off. Groceries will match.');
    const rows = mealRows(s.plan, MON);
    expect(rows.before.map((r) => [r.label, r.name, r.meta])).toContainEqual(['Lunch', 'Not cooking', 'Tap to add it back']);
    expect(rows.after.find((r) => r.label === 'Dinner')?.meta).toBe('Cooked fresh, with hot phulka');

    const back = run(s, { type: 'restore', day: MON, meal: 'lunch' });
    expect(back.plan.skipped).toEqual({});
    expect(src.total(back.plan)).toBe(src.total(fresh));
    expect(back.toast?.text).toBe('Added back.');
  });

  it('the soak reminder skips a skipped lunch', () => {
    expect(soakFor(fresh, FRI)).toEqual({ what: 'the rajma', meals: 'lunch' });
    expect(soakFor(fresh, THU)).toBeNull();
    expect(soakFor(src.skipMeal(fresh, SAT, 'lunch').state, FRI)).toBeNull();
  });
});

describe('undo', () => {
  const snapshot = (p: PlanState) => JSON.stringify(p);
  const cases: [string, Action[]][] = [
    ['swap', [{ type: 'openSwap', day: MON, slot: 'sabzi', returnFocus: 'x' }, { type: 'pick', dishId: 'gajar-matar' }]],
    ['skip', [{ type: 'openSwap', day: MON, slot: 'breakfast', returnFocus: 'x' }, { type: 'skip' }]],
    ['never', [{ type: 'openSwap', day: MON, slot: 'dinner', returnFocus: 'x' }, { type: 'never' }]],
    ['shuffle', [{ type: 'shuffle' }]],
  ];
  for (const [name, actions] of cases) {
    it(`restores the plan, picks, skips and never list after a ${name}`, () => {
      // Start from a state that already has a pick, a skip and a never, so all four are exercised.
      let s = run(ui(),
        { type: 'openSwap', day: TUE, slot: 'snack', returnFocus: 'x' }, { type: 'pick', dishId: 'masala-corn' },
        { type: 'openSwap', day: WED, slot: 'snack', returnFocus: 'x' }, { type: 'skip' },
        { type: 'openSwap', day: THU, slot: 'breakfast', returnFocus: 'x' }, { type: 'never' });
      const before = snapshot(s.plan);
      s = run(s, ...actions);
      expect(snapshot(s.plan)).not.toBe(before);
      s = run(s, { type: 'undo' });
      expect(snapshot(s.plan)).toBe(before);
      expect(s.toast).toBeNull();
    });
  }

  it('restores after an add-back too', () => {
    let s = run(ui(), { type: 'openSwap', day: MON, slot: 'snack', returnFocus: 'x' }, { type: 'skip' });
    const before = snapshot(s.plan);
    s = run(s, { type: 'restore', day: MON, meal: 'snack' }, { type: 'undo' });
    expect(snapshot(s.plan)).toBe(before);
  });

  it('a toast that times out takes its Undo with it', () => {
    let s = run(ui(), { type: 'shuffle' });
    s = run(s, { type: 'dismissToast', id: s.toast!.id });
    expect(run(s, { type: 'undo' }).plan).toBe(s.plan);
  });
});

describe('never suggest', () => {
  it('removes the dish for good and puts in the best alternative', () => {
    const s = run(ui(), { type: 'openSwap', day: MON, slot: 'sabzi', returnFocus: 'x' }, { type: 'never' });
    expect(src.dayDishes(s.plan, MON).sabzi?.id).toBe('gajar-matar');
    expect(s.plan.never).toEqual({ 'methi-aloo': true });
    expect(s.toast?.text).toBe('No more aloo methi. Swapped in gajar matar.');
    for (let day = 0; day < 7; day++) {
      expect(src.getAlternatives(s.plan, day, 'sabzi').some((a) => a.dish.id === 'methi-aloo')).toBe(false);
    }
  });
});

describe('paneer at most once a week', () => {
  it('no paneer alternatives while Thursday has paneer bhurji', () => {
    const wed = src.getAlternatives(fresh, WED, 'sabzi').map((a) => a.dish.id);
    expect(wed).toContain('aloo-matar'); // gravies are allowed without a dal
    expect(wed.filter((id) => src.dish(id)?.paneer)).toEqual([]);
  });

  it('Thursday’s own paneer slot may swap to another paneer dish', () => {
    const thu = src.getAlternatives(fresh, THU, 'sabzi').map((a) => a.dish.id);
    expect(thu).toEqual(expect.arrayContaining(['palak-paneer', 'matar-paneer']));
  });

  it('once Thursday’s paneer is swapped out, paneer is free again elsewhere', () => {
    const s = src.applySwap(fresh, THU, 'sabzi', 'aloo-matar').state;
    expect(src.getAlternatives(s, WED, 'sabzi').some((a) => a.dish.paneer)).toBe(true);
  });
});

describe('shuffle', () => {
  it('keeps picks, the carried-forward dinner and skipped meals; changes the rest', () => {
    let s = run(ui(),
      { type: 'openSwap', day: MON, slot: 'breakfast', returnFocus: 'x' }, { type: 'pick', dishId: 'kanda-poha' },
      { type: 'openSwap', day: MON, slot: 'snack', returnFocus: 'x' }, { type: 'skip' });
    const before = src.dayDishes(s.plan, MON);
    s = run(s, { type: 'shuffle' });
    const after = src.dayDishes(s.plan, MON);
    expect(after.breakfast?.id).toBe('kanda-poha');
    expect(after.snack?.id).toBe(before.snack?.id);
    expect(after.carry).toBe(true);
    expect(after.dinner?.id).toBe(after.sabzi?.id);
    expect(after.dal?.id).not.toBe(before.dal?.id);
    expect(after.sabzi?.id).not.toBe(before.sabzi?.id);
    expect(s.toast?.text).toBe('New Monday. Kept the dishes you picked.');
    // Other days untouched.
    expect(JSON.stringify(s.plan.week.days.slice(1))).toBe(JSON.stringify(fresh.week.days.slice(1)));
  });

  it('keeps the leftovers night', () => {
    const s = src.shuffleDay(fresh, 6).state;
    expect(dinnerText(s, 6)).toBe('Dinner: leftovers night');
  });

  it('never puts a dish already in the week', () => {
    let s = fresh;
    for (let i = 0; i < 10; i++) s = src.shuffleDay(s, i % 7).state;
    const ids = s.week.days.flatMap((d) => Object.values(d.meals).flatMap((m) => (m && m.shape !== 'leftovers' ? (m.shape === 'thali' ? [m.dal_id, m.sabzi_id] : [m.dish_id]) : [])));
    const carried = s.week.days.filter((_, i) => src.dayDishes(s, i).carry).length;
    expect(new Set(ids).size).toBe(ids.length - carried);
  });
});

describe('search with a filter', () => {
  it('applies both', () => {
    const alts = src.getAlternatives(fresh, MON, 'sabzi');
    const cur = src.currentDish(fresh, MON, 'sabzi')!;
    expect(filterAlternatives(alts, cur, 'cheap', 'aloo').map((a) => a.dish.name)).toEqual(['Jeera aloo']);
    expect(filterAlternatives(alts, cur, 'all', 'zzz')).toEqual([]);
  });
});

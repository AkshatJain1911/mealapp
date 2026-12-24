import { describe, expect, it, vi } from 'vitest';
import { mockPlanSource as src } from '@/plan/mock-source';
import { applyTrade, canTrade, tradeDays } from '@/plan/trade';
import type { PlanState } from '@/plan/types';
import { NO_ORDER, emptyWeek, type Order } from '@/store/doc';
import { choicesFor, haveFrom, haveWithoutPlan, tonightChoices } from './choices';
import { appSteps, catalogueIngredients, fitsMood, spoils } from './dishes';
import { keepNote, mealView, missedFact, nextMeal, pickTask, dayMeals, greeting, shopText, type TaskFacts } from './model';
import { confirmBought, haveEverything, notYet, sendToApp } from './order';
import { PLACEHOLDER_STEPS } from './steps/placeholder-steps';
import { REFERENCE_STEPS } from './steps/reference-steps';
import { MOCK_DISHES } from '@/plan/mock-data';
import { dishes as DATA_DISHES } from '@mealapp/data';
import { mockInitialState } from '@/plan/mock-data';

// The design's fixed week, through the mock source: these tests are about the app's own logic.
vi.mock('@/plan/source', async () => ({ planSource: (await import('@/plan/mock-source')).mockPlanSource }));

const week = mockInitialState(); // the design's week
const MON = 0, TUE = 1, WED = 2, THU = 3, SAT = 5, SUN = 6;
const h = (hh: number, mm = 0) => hh * 60 + mm;
const none = { cooked: {}, out: {} };
const free = () => false;
const marks = () => ({ ...emptyWeek('2026-12-28') });

describe('which meal shows', () => {
  it.each([
    [h(6), 'breakfast'], [h(10, 59), 'breakfast'], [h(11), 'lunch'], [h(15, 59), 'lunch'],
    [h(16), 'dinner'], [h(21, 29), 'dinner'],
  ])('at %i minutes: %s', (mins, slot) => {
    expect(nextMeal(week, WED, mins, none)).toEqual({ kind: 'meal', slot });
  });

  it('after 9:30 pm asks how dinner was', () => {
    expect(nextMeal(week, WED, h(21, 30), none)).toEqual({ kind: 'rate' });
  });

  it('a cooked meal moves on to the next', () => {
    expect(nextMeal(week, WED, h(9), { cooked: { '2:breakfast': true }, out: {} })).toEqual({ kind: 'meal', slot: 'lunch' });
    expect(nextMeal(week, WED, h(19), { cooked: { '2:dinner': true }, out: {} })).toEqual({ kind: 'rate' });
  });

  it('a meal eaten out shows the out card until its time is up', () => {
    const out = { cooked: {}, out: { '2:lunch': true as const } };
    expect(nextMeal(week, WED, h(13), out)).toEqual({ kind: 'out', slot: 'lunch' });
    expect(nextMeal(week, WED, h(17), out)).toEqual({ kind: 'meal', slot: 'dinner' });
  });

  it('a meal skipped on /plan is passed over', () => {
    const p = src.skipMeal(week, WED, 'lunch').state;
    expect(nextMeal(p, WED, h(13), none)).toEqual({ kind: 'meal', slot: 'dinner' });
  });

  it('no rating after the leftovers night, or a dinner eaten out', () => {
    expect(nextMeal(week, SUN, h(22), none)).toEqual({ kind: 'done' });
    expect(nextMeal(week, WED, h(22), { cooked: {}, out: { '2:dinner': true } })).toEqual({ kind: 'done' });
  });

  it('a day with no plan has nothing to show', () => {
    const empty: PlanState = { ...week, week: { ...week.week, days: week.week.days.map((d) => ({ ...d, meals: {} })) } };
    expect(nextMeal(empty, WED, h(9), none)).toEqual({ kind: 'done' });
  });
});

describe('the meal card', () => {
  it('Wednesday: aloo gobi lunch, khichdi dinner, as in the design', () => {
    expect(mealView(week, WED, 'lunch')).toMatchObject({ name: 'Aloo gobi', meta: '35 min, with phulka, dahi and salad' });
    expect(mealView(week, WED, 'dinner')).toMatchObject({ name: 'Moong dal khichdi', meta: '12 min, with papad and ghee' });
  });

  it('a thali is named for both dishes, on rice', () => {
    expect(mealView(week, MON, 'lunch')).toMatchObject({ name: 'Dal tadka and aloo methi', meta: '40 min, with rice, dahi and salad' });
  });

  it('a carried-forward dinner is the lunch sabzi with hot phulka; nothing new is cooked', () => {
    expect(mealView(week, MON, 'dinner')).toMatchObject({ name: 'Aloo methi', carry: true, cooked: [] });
  });

  const at = (day: number, today: number, mins: number, m: Parameters<typeof nextMeal>[3] = none) =>
    dayMeals(week, day, today, mins, nextMeal(week, today, mins, m), m).map((x) => [x.slot, x.state]);

  it('today: what is over, what is next, what comes later', () => {
    expect(at(WED, WED, h(8))).toEqual([['breakfast', 'next'], ['lunch', 'later'], ['snack', 'later'], ['dinner', 'later']]);
    expect(at(WED, WED, h(19))).toEqual([['breakfast', 'past'], ['lunch', 'past'], ['snack', 'past'], ['dinner', 'next']]);
    expect(at(WED, WED, h(22)).at(-1)).toEqual(['dinner', 'rate']);
  });

  it('cooked early, or eaten out: said so, and the next meal moves on', () => {
    expect(at(WED, WED, h(8), { cooked: { '2:breakfast': true }, out: {} }).slice(0, 2)).toEqual([['breakfast', 'past'], ['lunch', 'next']]);
    expect(at(WED, WED, h(19), { cooked: {}, out: { '2:dinner': true } }).at(-1)).toEqual(['dinner', 'out']);
  });

  it('other days: all over, or all to come; a week that has not started has nothing next', () => {
    expect(new Set(at(TUE, WED, h(12)).map((x) => x[1]))).toEqual(new Set(['past']));
    expect(new Set(at(THU, WED, h(12)).map((x) => x[1]))).toEqual(new Set(['later']));
    expect(new Set(dayMeals(week, MON, MON, 0, null, none).map((x) => x.state))).toEqual(new Set(['later']));
  });

  it('the greeting follows the clock', () => {
    expect([greeting(h(8), 'Asha'), greeting(h(13), 'Asha'), greeting(h(19), 'Asha')]).toEqual(['Good morning, Asha', 'Good afternoon, Asha', 'Good evening, Asha']);
  });

  it('what is left to get', () => {
    expect([shopText(32), shopText(1), shopText(0), shopText(3, true)]).toEqual(['32 items to get', '1 item to get', 'All bought', '3 new items to get']);
  });
});

describe('task priority', () => {
  const facts = (f: Partial<TaskFacts>): TaskFacts => ({ status: 'none', missing: null, missed: null, need: null, soak: null, toOrder: 0, ...f });
  const all = facts({
    status: 'sent', missing: { id: 'moong-dal', slot: 'dinner' }, missed: { canMove: true, item: 'cauliflower' },
    need: { ids: ['pav'], slot: 'dinner', bought: true }, soak: { what: 'the rajma', meals: 'lunch' }, toOrder: 32,
  });

  it('order went through? first, then out of stock, skipped meal, items needed, soak, not ordered', () => {
    expect(pickTask(all)?.type).toBe('asked');
    expect(pickTask({ ...all, status: 'bought' })?.type).toBe('missing');
    expect(pickTask({ ...all, status: 'bought', missing: null })?.type).toBe('missed');
    expect(pickTask({ ...all, status: 'bought', missing: null, missed: null })?.type).toBe('need');
    expect(pickTask({ ...all, status: 'bought', missing: null, missed: null, need: null })?.type).toBe('soak');
    expect(pickTask({ ...all, status: 'none', missing: null, missed: null, need: null, soak: null })).toEqual({ type: 'order', count: 32 });
  });

  it('nothing to buy: no shopping task; after buying, what is left is "new items to buy"', () => {
    expect(pickTask(facts({ toOrder: 0 }))).toBeNull();
    expect(pickTask(facts({ status: 'bought', toOrder: 0 }))).toBeNull();
    expect(pickTask(facts({ status: 'bought', toOrder: 5 }))).toEqual({ type: 'extra', count: 5 });
  });

  it('one card at most: today\'s items and soaking come before new items to buy', () => {
    expect(pickTask(facts({ status: 'bought', toOrder: 3, need: { ids: ['carrot'], slot: 'dinner', bought: true } }))?.type).toBe('need');
    expect(pickTask(facts({ status: 'bought', toOrder: 3, soak: { what: 'rajma', meals: 'lunch' } }))?.type).toBe('soak');
  });

  it('an empty need is no task', () => {
    expect(pickTask(facts({ status: 'bought', need: { ids: [], slot: 'dinner', bought: true } }))).toBeNull();
  });
});

describe('did you skip lunch?', () => {
  const lunchIds = catalogueIngredients('aloo-gobi');
  it('asks after lunch time when the lunch uses something that spoils', () => {
    expect(missedFact(week, WED, h(16, 30), '2026-12-30', marks(), lunchIds, true)).toEqual({ canMove: true, item: expect.stringMatching(/cauliflower/) });
  });
  it('not before lunch time is over', () => {
    expect(missedFact(week, WED, h(15), '2026-12-30', marks(), lunchIds, true)).toBeNull();
  });
  it('not after Start cooking, a cooked mark, eating out, or once already asked today', () => {
    for (const k of ['started', 'cooked', 'out'] as const) expect(missedFact(week, WED, h(17), '2026-12-30', { ...marks(), [k]: { '2:lunch': true } }, lunchIds, true)).toBeNull();
    expect(missedFact(week, WED, h(17), '2026-12-30', { ...marks(), asked: { '2026-12-30': true } }, lunchIds, true)).toBeNull();
  });
  it('not when nothing in it spoils', () => {
    expect(missedFact(week, WED, h(17), '2026-12-30', marks(), ['rice', 'moong-dal'], true)).toBeNull();
  });
});

describe('swap with another day', () => {
  it('Wednesday dinner trades with Thursday, not Friday (Friday’s rice lunch + khichdi would be two rice meals)', () => {
    expect(tradeDays(week, WED, 'dinner', WED, free)).toEqual([THU]);
  });

  it('never with a carried-forward dinner or the leftovers night', () => {
    expect(canTrade(week, WED, SAT, 'dinner', free)).toBe(false);
    expect(canTrade(week, WED, SUN, 'dinner', free)).toBe(false);
    expect(canTrade(week, MON, TUE, 'dinner', free)).toBe(false);
  });

  it('lunches trade only between days whose dinners work the same way', () => {
    expect(canTrade(week, WED, THU, 'lunch', free)).toBe(true);
    expect(canTrade(week, WED, MON, 'lunch', free)).toBe(false); // Monday's dinner is its lunch again
  });

  it('a carried-forward dinner goes with its lunch', () => {
    expect(canTrade(week, MON, TUE, 'lunch', free)).toBe(true);
    const t = applyTrade(week, MON, TUE, 'lunch');
    const mon = src.dayDishes(t, MON);
    expect([mon.dal?.id, mon.sabzi?.id, mon.dinner?.id, mon.carry]).toEqual(['masoor-dal', 'soya-chunks-curry', 'soya-chunks-curry', true]);
    expect(src.dayDishes(t, TUE).dinner?.id).toBe('methi-aloo');
  });

  it('the user’s picks move with their dish', () => {
    const p = { ...week, picks: { '2:dinner': true as const } };
    expect(applyTrade(p, WED, THU, 'dinner').picks).toEqual({ '3:dinner': true });
  });

  it('not with a skipped, cooked or past meal', () => {
    expect(canTrade(src.skipMeal(week, THU, 'dinner').state, WED, THU, 'dinner', free)).toBe(false);
    expect(canTrade(week, WED, THU, 'dinner', (d, m) => d === WED && m === 'dinner')).toBe(false);
  });

  it('the trade keeps the grocery list the same (the same dishes, other days)', () => {
    const t = applyTrade(week, WED, THU, 'dinner');
    expect(src.total(t)).toBe(src.total(week));
  });
});

describe('choices', () => {
  const ingredientsOf = catalogueIngredients;
  const listIds = new Set(['rice', 'moong-dal', 'atta', 'potato', 'onion', 'tomato', 'curd', 'ghee']);

  it('before buying: "at home" is only staples on the list and "already have it" ticks', () => {
    const have = haveFrom({ bought: null, off: { potato: true }, listIds });
    expect(have('rice')).toBe(true);
    expect(have('potato')).toBe(true); // ticked as had
    expect(have('tomato')).toBe(false); // on the list, but not bought
    expect(have('salt')).toBe(true); // a basic
  });

  it('after buying: what was bought', () => {
    const have = haveFrom({ bought: { tomato: 1 }, off: {}, listIds });
    expect(have('tomato')).toBe(true);
    expect(have('cauliflower')).toBe(false);
  });

  it('home dishes need nothing new; new ones list exactly what is missing and its cost', () => {
    const have = haveFrom({ bought: Object.fromEntries([...listIds].map((id) => [id, 1])), off: {}, listIds });
    const c = choicesFor({ plan: week, day: WED, meal: 'dinner', locked: free, mood: 'all', have, ingredientsOf });
    for (const d of c.home) expect(ingredientsOf(d.id).every(have)).toBe(true);
    for (const n of c.fresh) {
      expect(n.missing.length).toBeGreaterThan(0);
      expect(n.missing.every((id) => !have(id))).toBe(true);
      expect(n.cost_paise).toBeGreaterThan(0);
    }
    expect(c.trade.map((t) => t.dish.id)).toEqual(['sattu-paratha']);
  });

  it('moods filter every group; quick is 20 minutes or less', () => {
    const have = haveWithoutPlan({});
    const c = choicesFor({ plan: week, day: WED, meal: 'dinner', locked: free, mood: 'quick', have, ingredientsOf });
    for (const d of [...c.trade.map((t) => t.dish), ...c.home, ...c.fresh.map((f) => f.dish)]) expect(d.prep_mins).toBeLessThanOrEqual(20);
    expect(fitsMood({ ...MOCK_DISHES[0]!, prep_mins: 20 }, 'quick')).toBe(true);
    expect(fitsMood({ ...MOCK_DISHES[0]!, prep_mins: 21 }, 'quick')).toBe(false);
  });

  it('tonight with no plan: dinner dishes, never the "never" ones', () => {
    const c = tonightChoices({ household: week.household, date: '2026-12-28', never: { 'veg-pulao': true }, mood: 'all', have: haveWithoutPlan({}), ingredientsOf });
    const ids = [...c.home, ...c.fresh.map((f) => f.dish)].map((d) => d.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids).not.toContain('veg-pulao');
    expect(ids).not.toContain('leftovers');
  });
});

describe('what happens to food that spoils', () => {
  it('khichdi: rice and dal keep', () => {
    expect(keepNote(week, WED, 'dinner', catalogueIngredients)).toMatch(/keep for weeks, so nothing is wasted\.$/);
  });
  it('aloo gobi: the cauliflower won’t keep (unless a later meal uses it)', () => {
    const note = keepNote(week, WED, 'lunch', catalogueIngredients);
    expect(note).toMatch(/cauliflower/);
  });
  it('a carried-forward dinner keeps in the fridge', () => {
    expect(keepNote(week, MON, 'dinner', catalogueIngredients)).toBe('Aloo methi from lunch keeps in the fridge till tomorrow.');
  });
  it('spoils: vegetables and paneer yes; rice and dal no', () => {
    expect(spoils('cauliflower')).toBe(true);
    expect(spoils('paneer')).toBe(true);
    expect(spoils('rice')).toBe(false);
    expect(spoils('moong-dal')).toBe(false);
  });
});

describe('order status', () => {
  const sent = { store: 'swiggy' as const, items: { potato: 1, onion: 2 }, missing: ['paneer'], total_paise: 335700, at: '2026-12-30T10:00:00Z' };

  it('Open … to pay sets "sent to app", never bought', () => {
    const o = sendToApp(NO_ORDER, sent);
    expect(o.status).toBe('sent');
    expect(o.bought).toEqual({});
  });

  it('Yes, it did → bought; what was missing stays to buy', () => {
    const o = confirmBought(sendToApp(NO_ORDER, sent));
    expect(o).toMatchObject({ status: 'bought', sent: null, bought: { potato: 1, onion: 2 }, missing: ['paneer'] });
    expect(o.history).toHaveLength(1);
    expect(o.history[0]).toMatchObject({ kind: 'main', store: 'swiggy', items: { potato: 1, onion: 2 }, total_paise: 335700 });
  });

  it('Not yet → back to not ordered (or bought, if an earlier order went through)', () => {
    expect(notYet(sendToApp(NO_ORDER, sent)).status).toBe('none');
    const earlier: Order = { ...NO_ORDER, status: 'bought', bought: { rice: 1 } };
    expect(notYet(sendToApp(earlier, sent))).toEqual({ ...earlier, status: 'bought', sent: null });
  });

  it('bought packs add up across orders', () => {
    const first = confirmBought(sendToApp(NO_ORDER, sent));
    const second = confirmBought(sendToApp(first, { ...sent, items: { onion: 1, paneer: 1 }, missing: [] }));
    expect(second.bought).toEqual({ potato: 1, onion: 3, paneer: 1 });
  });

  it('I have everything → bought, nothing missing', () => {
    expect(haveEverything(NO_ORDER, { potato: 2 })).toEqual({ status: 'bought', sent: null, bought: { potato: 2 }, missing: [], history: [] });
  });
});

describe('cooking steps', () => {
  it('every cookable plan dish has steps: 16 from the design, 142 placeholders, no overlap', () => {
    expect(Object.keys(REFERENCE_STEPS)).toHaveLength(16);
    expect(Object.keys(PLACEHOLDER_STEPS)).toHaveLength(142);
    expect(Object.keys(REFERENCE_STEPS).filter((k) => k in PLACEHOLDER_STEPS)).toEqual([]);
    for (const d of MOCK_DISHES) if (d.id !== 'leftovers') expect(appSteps(d.id).length, d.id).toBeGreaterThan(0);
  });

  it('every dataset dish has its own steps, not the fallback line', () => {
    const missing = DATA_DISHES.filter((d) => appSteps(d.id).length === 0).map((d) => d.id);
    expect(missing).toEqual([]);
  });

  it('soaked whole legumes are soaked, then pressure cooked until completely soft', () => {
    const ids = ['rajma', 'kala-chana', 'lobia', 'kala-chana-chaat', 'chole', 'dal-makhani', 'matki-usal', 'puttu-kadala', 'ghugni', 'misal-pav', 'chana-sundal'];
    for (const id of ids) {
      const text = appSteps(id).join(' ').toLowerCase();
      expect(text, id).toMatch(/soak/);
      expect(text, id).toMatch(/pressure cook/);
      expect(text, id).toMatch(/completely soft/);
    }
  });

  it('every dataset dish soaked overnight says to soak it', () => {
    for (const d of DATA_DISHES) if (d.soak_overnight) expect(appSteps(d.id).join(' ').toLowerCase(), d.id).toMatch(/soak/);
  });
});

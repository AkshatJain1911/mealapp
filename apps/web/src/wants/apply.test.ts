import { describe, expect, it, vi } from 'vitest';
import { CATALOGUE } from '@/groceries/build-list';
import { needFor, withBaseline } from '@/groceries/week-need';
import { mockPlanSource as src } from '@/plan/mock-source';
import { MOCK_DISHES, mockInitialState } from '@/plan/mock-data';
import { emptyDoc, rollover, withPlan, type AppDoc } from '@/store/doc';
import { WEEK_START, addRepeat, applyWant, applyWay, matchWant, needsChoice, removeRepeat, turnOffWay, wayRows, type Now } from './apply';
import { FOODS, WAYS } from './placeholder';
import type { PlanState } from '@/plan/types';
import type { MyRecipe } from '@/recipes/types';
import type { Addon } from '@/store/doc';

// The design's fixed week, through the mock source: these tests are about the app's own logic.
vi.mock('@/plan/source', async () => ({ planSource: (await import('@/plan/mock-source')).mockPlanSource }));

const WEEK = '2026-12-21';
const planned = (): AppDoc => withBaseline(withPlan({ ...emptyDoc(WEEK), week: { ...emptyDoc(WEEK).week, setup: 'done' } }, mockInitialState(WEEK)));
const items = (d: AppDoc) => new Map(needFor(d.week.plan!, d.recipes, d.week.addons).items.map((i) => [i.id, i.packs]));
const meal = (d: AppDoc, day: number, slot: 'breakfast' | 'lunch' | 'snack' | 'dinner') => d.week.plan!.week.days[day]!.meals[slot];
const MON_MORNING: Now = { day: 0, minutes: 8 * 60 };

/** The cook's WhatsApp message in Hindi, as the cook sheet makes it: the planner's day, plus what the household added. */
async function hindiMessage(plan: PlanState, day: number, recipes: Readonly<Record<string, MyRecipe>> = {}, addons: readonly Addon[] = []): Promise<string> {
  const { plannerSource } = await import('@/plan/planner-source');
  const { cookExtras } = await import('@/plan/view');
  const { cookMessage } = await import('@/plan/cook-message');
  const { cook } = await import('@/i18n/cook/hi');
  const menu = plannerSource.cookDay(plan, day);
  return cookMessage(menu, 'hi', cook, cookExtras(menu, day, recipes, addons));
}

describe('a picked dish', () => {
  it('veg household, fish at Monday lunch for everyone: the dal stays, dinner keeps its sabzi fresh, groceries keep it', () => {
    const d = planned();
    expect(meal(d, 0, 'lunch')).toMatchObject({ shape: 'thali', dal_id: 'dal-tadka', sabzi_id: 'methi-aloo' });
    expect(meal(d, 0, 'dinner')).toMatchObject({ shape: 'plate', dish_id: 'methi-aloo' });
    const n = applyWant(d, { dish_id: 'fish-curry', who: 'all', day: 0, meal: 'lunch' });
    expect(meal(n, 0, 'lunch')).toMatchObject({ shape: 'thali', dal_id: 'dal-tadka', sabzi_id: 'fish-curry' });
    // Never carried: dinner is still methi aloo, now its own cooking.
    expect(meal(n, 0, 'dinner')).toMatchObject({ shape: 'plate', dish_id: 'methi-aloo' });
    expect(src.dayDishes(n.week.plan!, 0).carry).toBe(false);
    const list = items(n);
    expect(list.has('fish')).toBe(true);
    expect(list.has('methi-leaves')).toBe(true);
    expect(list.has('potato')).toBe(true);
    // Every other meal of the week has no fish, meat or egg.
    n.week.plan!.week.days.forEach((day, i) => {
      for (const [slot, m] of Object.entries(day.meals)) {
        if (i === 0 && slot === 'lunch') continue;
        const ids = !m ? [] : m.shape === 'thali' ? [m.dal_id, m.sabzi_id] : m.shape === 'leftovers' ? [] : [m.dish_id];
        for (const id of ids) { expect(CATALOGUE.dishes.has(id)).toBe(true); expect(['nonveg', 'egg']).not.toContain(CATALOGUE.dishes.get(id)!.type); }
      }
    });
  });

  it('a lunch with no sabzi: the dish goes next to the dal', () => {
    const d = planned();
    expect(meal(d, 4, 'lunch')).toMatchObject({ shape: 'plate', dish_id: 'kadhi-pakora' });
    const n = applyWant(d, { dish_id: 'egg-curry', who: 'all', day: 4, meal: 'lunch' });
    expect(meal(n, 4, 'lunch')).toMatchObject({ shape: 'thali', dal_id: 'kadhi-pakora', sabzi_id: 'egg-curry' });
  });

  it('at dinner it is the dinner, on its base; the lunch is untouched', () => {
    const d = planned();
    const n = applyWant(d, { dish_id: 'chicken-curry', who: 'all', day: 1, meal: 'dinner' });
    expect(meal(n, 1, 'dinner')).toMatchObject({ shape: 'plate', dish_id: 'chicken-curry' });
    expect(meal(n, 1, 'lunch')).toEqual(meal(d, 1, 'lunch'));
  });

  it('just me adds one portion and keeps the family meal; everyone replaces it', () => {
    const d = planned();
    const me = applyWant(d, { dish_id: 'fish-curry', who: 'me', day: 0, meal: 'lunch' });
    expect(meal(me, 0, 'lunch')).toEqual(meal(d, 0, 'lunch'));
    expect(me.week.addons).toEqual([{ key: '0:lunch', dish_id: 'fish-curry', by: 'want' }]);
    const all = applyWant(d, { dish_id: 'fish-curry', who: 'all', day: 0, meal: 'lunch' });
    const fishMe = items(me).get('fish')!;
    const fishAll = items(all).get('fish')!;
    expect(fishMe).toBeGreaterThan(0);
    expect(fishMe).toBeLessThanOrEqual(fishAll);
    // Just me keeps the family's methi aloo; everyone's lunch loses it to fish (dinner still has it).
    expect(items(me).get('methi-leaves')).toBeGreaterThanOrEqual(items(all).get('methi-leaves')!);
    // One just-me pick per meal: a second replaces the first.
    const again = applyWant(me, { dish_id: 'tawa-fish-fry', who: 'me', day: 0, meal: 'lunch' });
    expect(again.week.addons).toEqual([{ key: '0:lunch', dish_id: 'tawa-fish-fry', by: 'want' }]);
  });

  it('want dishes never appear as swap alternatives', () => {
    const want = new Set(Object.values(FOODS).flatMap((f) => f.dishes).filter((id) => !MOCK_DISHES.some((m) => m.id === id)));
    const p = planned().week.plan!;
    for (let day = 0; day < 7; day++) for (const slot of ['breakfast', 'dal', 'sabzi', 'snack', 'dinner'] as const) {
      for (const a of src.getAlternatives(p, day, slot)) expect(want.has(a.dish.id)).toBe(false);
    }
  });
});

describe('every Friday', () => {
  it('sets this Friday dinner and every new week, until turned off', () => {
    const d = addRepeat(planned(), 'fish-curry', 'all', MON_MORNING);
    expect(meal(d, 4, 'dinner')).toMatchObject({ dish_id: 'fish-curry' });
    const next = rollover(d, '2026-12-28', (w) => mockInitialState(w), WEEK, true);
    expect(meal(next, 4, 'dinner')).toMatchObject({ dish_id: 'fish-curry' });
    const off = removeRepeat(next, d.repeats[0]!.id);
    const after = rollover(off, '2027-01-04', (w) => mockInitialState(w), '2026-12-28', true);
    expect(meal(after, 4, 'dinner')).not.toMatchObject({ dish_id: 'fish-curry' });
  });

  it('a veg household\'s new week has no fish except the repeat', () => {
    const d = addRepeat(planned(), 'fish-curry', 'me', MON_MORNING);
    const next = rollover(d, '2026-12-28', (w) => mockInitialState(w), WEEK, true);
    expect(next.week.addons).toEqual([{ key: '4:dinner', dish_id: 'fish-curry', by: 'want' }]);
  });
});

describe('ways of eating', () => {
  it('high protein for everyone lists whole meals before and after, and can be unticked', () => {
    const d = planned();
    const rows = wayRows(d, 'protein', 'all', MON_MORNING);
    expect(rows.length).toBeGreaterThan(2);
    for (const r of rows) expect(r.kind).toBe('change');
    const drop = rows[0]!.id;
    const n = applyWay(d, { key: 'protein', who: 'all', span: 'week', dropped: [drop], now: MON_MORNING, day: null });
    expect(n.week.way!.changes.length).toBe(rows.length - 1);
    expect(meal(n, rows[0]!.day, rows[0]!.meal)).toEqual(rows[0]!.before);
    expect(meal(n, rows[1]!.day, rows[1]!.meal)).toEqual(rows[1]!.after);
  });

  it('turning a way off restores its meals but keeps the user\'s own swaps', () => {
    const d = planned();
    const n = applyWay(d, { key: 'protein', who: 'all', span: 'week', dropped: [], now: MON_MORNING, day: null });
    const [a, b] = n.week.way!.changes;
    // The user swaps one of the changed meals themselves.
    const own = withPlan(n, src.applySwap(n.week.plan!, b!.day, b!.meal === 'lunch' ? 'sabzi' : b!.meal as 'breakfast' | 'snack' | 'dinner', src.getAlternatives(n.week.plan!, b!.day, b!.meal === 'lunch' ? 'sabzi' : b!.meal as 'breakfast' | 'snack' | 'dinner')[0]!.dish.id).state);
    const swapped = meal(own, b!.day, b!.meal);
    const off = turnOffWay(own);
    expect(off.week.way).toBeNull();
    expect(meal(off, a!.day, a!.meal)).toEqual(a!.before);
    expect(meal(off, b!.day, b!.meal)).toEqual(swapped);
  });

  it('just me: add-ons and notes, the family meals unchanged; off removes the add-ons', () => {
    const d = planned();
    const n = applyWay(d, { key: 'protein', who: 'me', span: 'week', dropped: [], now: MON_MORNING, day: null });
    expect(n.week.plan).toEqual(d.week.plan);
    expect(n.week.addons.length).toBeGreaterThan(0);
    expect(n.week.addons.every((a) => a.by === 'protein')).toBe(true);
    expect(turnOffWay(n).week.addons).toEqual([]);
  });

  it.each(['jain', 'gluten'] as const)('%s: every remaining meal is checked; what can\'t be fixed needs a choice', (key) => {
    const d = planned();
    const rows = wayRows(d, key, 'all', MON_MORNING);
    const n = applyWay(d, { key, who: 'all', span: 'week', dropped: [], now: MON_MORNING, day: null });
    const left = needsChoice(n, MON_MORNING);
    expect(left.map((r) => r.id).sort()).toEqual(rows.filter((r) => r.kind === 'choice').map((r) => r.id).sort());
    // Nothing left that breaks the rule silently: every remaining meal either fits or is listed.
    const listed = new Set(left.map((r) => `${r.day}:${r.meal}`));
    const again = wayRows({ ...n, week: { ...n.week, way: null } }, key, 'all', MON_MORNING);
    for (const r of again) if (r.kind === 'change') expect(listed.has(`${r.day}:${r.meal}`) || false).toBe(false);
  });

  it('gluten: phulka turns to rice', () => {
    const d = planned();
    const n = applyWay(d, { key: 'gluten', who: 'all', span: 'week', dropped: [], now: MON_MORNING, day: null });
    const dinner = meal(n, 0, 'dinner');
    expect(dinner).toMatchObject({ base_id: 'plain-rice' });
  });

  it('vrat on the picked day only; everyone gets vrat meals', () => {
    const d = planned();
    const rows = wayRows(d, 'vrat', 'all', MON_MORNING, 2);
    expect(rows.every((r) => r.day === 2)).toBe(true);
    const n = applyWay(d, { key: 'vrat', who: 'all', span: 'week', dropped: [], now: MON_MORNING, day: 2 });
    expect(meal(n, 2, 'lunch')).toMatchObject({ dish_id: 'kuttu-poori-aloo' });
    expect(meal(n, 3, 'lunch')).toEqual(meal(d, 3, 'lunch'));
  });

  it('past meals are left alone', () => {
    const d = planned();
    const rows = wayRows(d, 'protein', 'all', { day: 2, minutes: 13 * 60 });
    expect(rows.every((r) => r.day > 2 || (r.day === 2 && (r.meal === 'snack' || r.meal === 'dinner')))).toBe(true);
  });

  it('from now on carries into new weeks', () => {
    const d = applyWay(planned(), { key: 'protein', who: 'all', span: 'always', dropped: [], now: MON_MORNING, day: null });
    const next = rollover(d, '2026-12-28', (w) => mockInitialState(w), WEEK, true);
    expect(next.week.way?.key).toBe('protein');
    expect(next.week.way!.changes.length).toBe(wayRows({ ...next, week: { ...next.week, plan: rollover(planned(), '2026-12-28', (w) => mockInitialState(w), WEEK, true).week.plan } }, 'protein', 'all', WEEK_START).length);
  });

  it('the rule-based ways have care notes, and the diabetes and gluten notes are as written', () => {
    expect(WAYS.sugar.care).toBe('This is general guidance, not medical advice. Follow what your doctor told you, especially if you take medicine for it.');
    expect(WAYS.gluten.care).toBe('If you have coeliac disease, check every label. Hing is often mixed with wheat flour, and besan can be too.');
    for (const k of ['jain', 'vrat'] as const) expect(WAYS[k].care?.length).toBeGreaterThan(10);
  });
});

describe('typing', () => {
  it.each([
    ['fish', 'fish'], ['machli', 'fish'], ['मछली', 'fish'], ['anda curry', 'egg'], ['murgh', 'chicken'], ['jhinga', 'prawn'],
    ['paneer', 'paneer'], ['no pyaz lehsun', 'jain'], ['vrat', 'vrat'], ['fasting', 'vrat'], ['gym', 'protein'], ['sugar', 'sugar'], ['halka khana', 'light'],
  ])('%s → %s', (t, key) => expect(matchWant(t)?.key).toBe(key));
  it('a miss is null (no guessing)', () => {
    expect(matchWant('sushi')).toBeNull();
    expect(matchWant('breakfast')).toBeNull();
    expect(matchWant('')).toBeNull();
  });
});

describe('extra shopping and notes', () => {
  it('fish for everyone buys more than for one; notes buy nothing', () => {
    const d = planned();
    const fish = (x: typeof d) => needFor(x.week.plan!, x.recipes, x.week.addons).items.find((i) => i.id === 'fish')?.need ?? 0;
    const me = fish(applyWant(d, { dish_id: 'fish-curry', who: 'me', day: 0, meal: 'lunch' }));
    const all = fish(applyWant(d, { dish_id: 'fish-curry', who: 'all', day: 0, meal: 'lunch' }));
    expect(me).toBeGreaterThan(0);
    expect(all).toBeGreaterThan(me);
    const jain = applyWay(d, { key: 'jain', who: 'me', span: 'week', dropped: [], now: MON_MORNING, day: null });
    expect(jain.week.addons.some((a) => a.note)).toBe(true);
    expect([...items(jain)]).toEqual([...items(d)]);
  });
});

describe('just me shows everywhere', () => {
  it('grocery list names the portion, and the cook message adds it to that meal', async () => {
    const d = applyWant(planned(), { dish_id: 'fish-curry', who: 'me', day: 0, meal: 'lunch' });
    const fish = needFor(d.week.plan!, d.recipes, d.week.addons).items.find((i) => i.id === 'fish')!;
    expect(fish.uses).toMatch(/fish curry for you/);
    const text = await hindiMessage(d.week.plan!, 0, d.recipes, d.week.addons);
    expect(text).toContain('फिश करी (एक प्लेट)');
    // Under its meal, not another.
    const { translate } = await import('@/i18n');
    expect(text.split('\n\n').find((b) => b.includes('फिश करी'))).toMatch(new RegExp(`^\\*${translate('hi', 'slots.lunch').toLocaleUpperCase('en')}\\*`));
    // Not on another day's message.
    expect(await hindiMessage(d.week.plan!, 1, d.recipes, d.week.addons)).not.toContain('फिश करी');
  });

  it('a no-onion-garlic plate for one is a note for the cook and buys nothing', async () => {
    const d = applyWay(planned(), { key: 'jain', who: 'me', span: 'week', dropped: [], now: MON_MORNING, day: null });
    const text = await hindiMessage(d.week.plan!, 0, d.recipes, d.week.addons);
    expect(text).toContain('बिना प्याज़ और लहसुन');
  });
});

describe('when do you want it?', () => {
  it('lunch today, tonight, the other dinners, then every Friday; dishes with no base are dinner only', async () => {
    const { whenOptions } = await import('./view');
    const d = planned();
    const o = whenOptions(d, MON_MORNING, 'fish-curry', 'all');
    expect(o.map((x) => x.label).slice(0, 3)).toEqual(['For lunch today', 'Tonight', 'Tomorrow dinner']);
    expect(o[0]!.note).toBe('instead of aloo methi');
    expect(o.at(-1)!.label).toBe('Every Friday');
    const pulao = whenOptions(d, MON_MORNING, 'paneer-pulao', 'all');
    expect(pulao[0]!.label).toBe('Tonight');
    // After dinner time on Monday: tomorrow first.
    expect(whenOptions(d, { day: 0, minutes: 23 * 60 }, 'fish-curry', 'me')[0]!.label).toBe('Tomorrow lunch');
  });
});

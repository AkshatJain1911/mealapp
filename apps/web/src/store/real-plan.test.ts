/**
 * The store, groceries and "Want something specific?" on the real planner (not the design's mock week):
 * the rules that must hold whatever week core plans.
 */
import { householdFromDraft, isCarriedForward, mealDishIds, type Household } from '@mealapp/core';
import { describe, expect, it } from 'vitest';
import { CATALOGUE } from '@/groceries/build-list';
import { needFor, withBaseline } from '@/groceries/week-need';
import { cookMessage } from '@/plan/cook-message';
import { plannerSource as src } from '@/plan/planner-source';
import { planFromToday } from '@/plan/from-today';
import { cookExtras } from '@/plan/view';
import { cook as hindi } from '@/i18n/cook/hi';
import { cookSteps } from '@/home/cooking';
import { choicesFor } from '@/home/choices';
import { mealView } from '@/home/model';
import { canTrade } from '@/plan/trade';
import { applyWant, wantMeal } from '@/wants/apply';
import { createAppStore } from './app-store';
import { DOC_KEY, V1_GROCERIES_KEY, V1_PLAN_KEY, emptyDoc, freshPlan, parseDoc, withPlan, type AppDoc, type FreshFor } from './doc';

const WEEK = '2026-12-21';
const NEXT = '2026-12-28';
const household: Household = householdFromDraft(
  { goals: [], members: ['large', 'medium', 'medium'], budget_per_person_weekly_paise: 175000, diet: 'veg', cuisines: [], slots: ['breakfast', 'lunch', 'snack', 'dinner'] },
  { id: 'local', wa_number: '' },
)!;
const freshFor: FreshFor = (weekOf, never) => src.makePlan(household, weekOf, never);
const plan = src.makePlan(household, WEEK);
const planned = (): AppDoc => withBaseline(withPlan({ ...emptyDoc(WEEK), week: { ...emptyDoc(WEEK).week, setup: 'done' } }, plan));
const isNonveg = (id: string) => CATALOGUE.dishes.get(id)?.type !== 'veg';

class MemStorage implements Storage {
  map = new Map<string, string>();
  get length() { return this.map.size; }
  clear() { this.map.clear(); }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) { this.map.set(k, v); }
  removeItem(k: string) { this.map.delete(k); }
}

describe('a veg household picks fish for everyone at a lunch whose sabzi goes on to dinner', () => {
  const day = plan.week.days.findIndex((d) => d.meals.lunch?.shape === 'thali' && isCarriedForward(d, 'dinner'));
  const lunch = plan.week.days[day]?.meals.lunch;
  const sabzi = lunch?.shape === 'thali' ? lunch.sabzi_id : '';
  const dal = lunch?.shape === 'thali' ? lunch.dal_id : '';
  const d = applyWant(planned(), { dish_id: 'fish-curry', who: 'all', day, meal: 'lunch' });
  const after = d.week.plan!.week.days[day]!;

  it('has such a day this week (the test relies on it)', () => {
    expect(day).toBeGreaterThanOrEqual(0);
  });

  it('keeps the dal, and only lunch changes', () => {
    expect(after.meals.lunch).toMatchObject({ shape: 'thali', dal_id: dal, sabzi_id: 'fish-curry' });
    expect(after.meals.dinner).toEqual(plan.week.days[day]!.meals.dinner);
  });

  it('never carries the fish into dinner: dinner is its own sabzi, cooked fresh', () => {
    expect(mealDishIds(after.meals.dinner!)).toEqual([sabzi]);
    expect(isCarriedForward(after, 'dinner')).toBe(false);
    expect(src.dayDishes(d.week.plan!, day)).toMatchObject({ carry: false, dinner: { id: sabzi } });
  });

  it('buys the fish and still buys dinner’s sabzi', () => {
    const items = needFor(d.week.plan!, d.recipes, d.week.addons).items;
    expect(items.some((i) => i.id === 'fish')).toBe(true);
    const lead = CATALOGUE.dishes.get(sabzi)!.ingredients.filter((x) => CATALOGUE.ingredients.get(x.ingredient_id)?.food_group === 'vegetable')
      .sort((a, b) => b.qty_per_serving - a.qty_per_serving)[0]!.ingredient_id;
    const dinnerUse = items.find((i) => i.id === lead)!.useList!.filter((u) => u.id === sabzi);
    expect(dinnerUse.some((u) => u.day === day && u.slots.includes('dinner'))).toBe(true);
  });

  it('puts meat, fish or egg nowhere else in the week', () => {
    d.week.plan!.week.days.forEach((x, i) => {
      for (const [slot, m] of Object.entries(x.meals)) {
        if (!m || (i === day && slot === 'lunch')) continue;
        expect(mealDishIds(m).filter(isNonveg)).toEqual([]);
      }
    });
  });

  it('tells the cook', () => {
    expect(() => src.cookDay(d.week.plan!, day)).not.toThrow();
    expect(cookMessage(src.cookDay(d.week.plan!, day), 'hi', hindi)).toContain('फिश करी');
  });
});

describe('just me, on the real planner', () => {
  it('adds one portion to the list and one line to the cook’s message', () => {
    const d = applyWant(planned(), { dish_id: 'fish-curry', who: 'me', day: 0, meal: 'lunch' });
    expect(d.week.plan).toEqual(plan);
    const fish = needFor(d.week.plan!, d.recipes, d.week.addons).items.find((i) => i.id === 'fish')!;
    expect(fish.uses).toMatch(/fish curry for you/);
    const menu = src.cookDay(d.week.plan!, 0);
    expect(cookMessage(menu, 'hi', hindi, cookExtras(menu, 0, d.recipes, d.week.addons))).toContain('फिश करी (एक प्लेट)');
  });
});

describe('a saved week reads back as it was', () => {
  const readsBack = (doc: AppDoc) => {
    const r = parseDoc(JSON.stringify(doc), WEEK, freshFor);
    expect(r.kind).toBe('ok');
    expect(r.kind === 'ok' && r.doc.week.plan).toEqual(doc.week.plan);
  };
  it('a whole week', () => readsBack(planned()));
  it('planned from Wednesday evening: that day has dinner only, and dinner is its main meal', () => {
    const p = planFromToday(plan, 2, 19 * 60);
    expect(p.week.days[2]!.meals.lunch).toBeUndefined();
    expect(p.week.days[2]!.meals.dinner).toBeDefined();
    readsBack(withPlan(emptyDoc(WEEK), p));
  });
  it('a household that plans dinner and no lunch', () => {
    const h = { ...household, slots: ['breakfast', 'dinner'] as Household['slots'] };
    readsBack(withPlan(emptyDoc(WEEK), src.makePlan(h, WEEK)));
  });
});

describe('a day whose main meal is dinner (planned after lunch, or no lunch planned)', () => {
  const evening = planFromToday(plan, 2, 19 * 60);
  const noLunch = src.makePlan({ ...household, slots: ['breakfast', 'dinner'] }, WEEK);
  const thaliDay = noLunch.week.days.findIndex((d) => d.meals.dinner?.shape === 'thali');

  it('shows on Today with its dishes and how to cook them', () => {
    for (const [p, day] of [[evening, 2], [noLunch, 0], [noLunch, thaliDay]] as const) {
      const v = mealView(p, day, 'dinner');
      expect(v).not.toBeNull();
      expect(v!.cooked.length).toBeGreaterThan(0);
      expect(cookSteps(v!).length).toBeGreaterThan(0);
    }
  });

  it('"Not feeling this?" offers other dishes for it', () => {
    const c = choicesFor({ plan: evening, day: 2, meal: 'dinner', locked: () => false, mood: 'all', have: () => true, ingredientsOf: () => ['rice'] });
    expect(c.slot === 'sabzi' || c.slot === 'dal').toBe(true);
    expect(c.home.length).toBeGreaterThan(0);
  });

  it('trades only with a dinner that is also a main meal', () => {
    for (let b = 3; b < 7; b++) expect(canTrade(evening, 2, b, 'dinner', () => false)).toBe(false);
  });

  it('a pick for everyone keeps its dal, as at lunch', () => {
    expect(thaliDay).toBeGreaterThanOrEqual(0);
    const before = noLunch.week.days[thaliDay]!.meals.dinner!;
    const after = wantMeal(noLunch, thaliDay, 'dinner', 'fish-curry').week.days[thaliDay]!.meals.dinner!;
    expect(after.shape).toBe('thali');
    expect(after.shape === 'thali' && before.shape === 'thali' && after.dal_id).toBe(before.shape === 'thali' && before.dal_id);
    expect(after.shape === 'thali' && after.sabzi_id).toBe('fish-curry');
  });
});

describe('cooking mode on the real planner', () => {
  it('every meal of the week has at least one real step, even a dish with no written steps', () => {
    for (let day = 0; day < 7; day++) for (const slot of ['breakfast', 'lunch', 'snack', 'dinner'] as const) {
      const v = mealView(plan, day, slot);
      if (!v || v.leftovers) continue;
      const steps = cookSteps(v);
      expect(steps.length, `${day} ${slot}`).toBeGreaterThan(0);
      expect(steps.every((x) => x.text.trim() !== ''), `${day} ${slot}`).toBe(true);
    }
  });
});

describe('the planner’s catalogue', () => {
  it('can draw every dish in it, the household’s own picks included (kuttu poori for vrat)', () => {
    for (const id of CATALOGUE.dishes.keys()) expect(() => src.dish(id), id).not.toThrow();
    expect(src.dish('kuttu-poori-aloo')?.name).toBeTruthy();
  });
});

describe('a new week', () => {
  it('leaves out the household’s "never" dishes', () => {
    const gone = mealDishIds(plan.week.days[1]!.meals.lunch!)[0]!;
    const next = freshPlan(NEXT, freshFor, { [gone]: true });
    const all = next.week.days.flatMap((x) => Object.values(x.meals).flatMap((m) => (m ? mealDishIds(m) : [])));
    expect(all).not.toContain(gone);
    expect(next.never).toEqual({ [gone]: true });
  });
});

describe('a plan saved by the plan screen before the one store (mealapp.plan.v1)', () => {
  it('becomes this week’s plan, with its choices and "never" list, and v1 goes only once v4 reads back', () => {
    const ls = new MemStorage();
    // As that screen saved it: next Monday's week, a swap and a skip, the household it was planned for.
    let v1 = src.makePlan(household, NEXT, { 'bread-upma': true });
    const alt = src.getAlternatives(v1, 2, 'breakfast')[0]!;
    v1 = src.applySwap(v1, 2, 'breakfast', alt.dish.id).state;
    v1 = src.skipMeal(v1, 4, 'dinner').state;
    ls.setItem(V1_PLAN_KEY, JSON.stringify(v1));
    ls.setItem(V1_GROCERIES_KEY, JSON.stringify({ week_of: NEXT, picks: { off: { potato: true }, qty: {}, basics: {}, local: false }, store: 'zepto' }));

    const store = createAppStore({ storage: () => ls, weekOf: () => WEEK, freshFor, normalise: withBaseline });
    const doc = store.getDoc();
    expect(doc.v).toBe(4);
    expect(doc.week.setup).toBe('done');
    expect(doc.never).toEqual({ 'bread-upma': true });
    const p = doc.week.plan!;
    expect(p.household).toEqual(household);
    expect(p.week.week_of).toBe(WEEK);
    expect(p.week.days.map((x) => x.meals)).toEqual(v1.week.days.map((x) => x.meals));
    expect(p.picks).toEqual(v1.picks);
    expect(p.skipped).toEqual(v1.skipped);
    expect(doc.week.store).toBe('zepto');
    expect(doc.week.picks.off).toEqual({ potato: true });
    expect(JSON.parse(ls.getItem(DOC_KEY)!).v).toBe(4);
    expect(ls.getItem(V1_PLAN_KEY)).toBeNull();
  });
});

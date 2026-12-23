/** On the real planner: cooking steps, tonight without a plan, changed answers, no-onion sides, and the cook's extra lines. */
import { mealBaseId, mealDishIds, type Household } from '@mealapp/core';
import { dishes } from '@mealapp/data';
import { describe, expect, it } from 'vitest';
import { buildGroceryList } from '@/groceries/build-list';
import { haveWithoutPlan, tonightChoices } from '@/home/choices';
import { cookSteps } from '@/home/cooking';
import { appSteps, catalogueIngredients } from '@/home/dishes';
import { mealView } from '@/home/model';
import { loadCookCatalogue } from '@/i18n/cook';
import { LANGUAGES } from '@/i18n/first-run';
import { cookMessage } from '@/plan/cook-message';
import { emptyPlanFor, planFromToday } from '@/plan/from-today';
import { plannerSource as src } from '@/plan/planner-source';
import type { PlanState } from '@/plan/types';
import { cookExtras } from '@/plan/view';
import { addRepeat, applyWay, replanWeek, WEEK_START } from '@/wants/apply';
import { NO_OG_SUFFIX, VRAT_MEALS, WANT_RECIPES, WAYS } from '@/wants/placeholder';
import { emptyDoc, withPlan, type AppDoc } from './doc';

const WEEK = '2026-12-21';
const home = (h: Partial<Household> = {}) => ({
  id: 'local', wa_number: '', members: ['large', 'medium', 'medium'], slots: ['breakfast', 'lunch', 'snack', 'dinner'],
  diet: 'veg', cuisines: [], budget_per_person_weekly_paise: 175000, ...h,
}) as Household;
const doc = (h: Household): AppDoc => withPlan(emptyDoc(WEEK), src.makePlan(h, WEEK));
const VEG = doc(home());
const typeOf = new Map(dishes.map((d) => [d.id, d.type]));

describe('cooking steps', () => {
  it('every dataset dish has some', () => {
    expect(dishes.filter((d) => !appSteps(d.id).length).map((d) => d.id)).toEqual([]);
  });

  it('end with the bread or rice the meal is really on, and with none for a dish on its own', () => {
    const WORD: Record<string, RegExp> = { 'plain-rice': /rice/, 'jeera-rice': /rice/, phulka: /phulka/, 'makki-roti': /makki/, puri: /puri/, bhatura: /bhatura/ };
    let own = 0;
    for (const h of [home(), home({ diet: 'nonveg', cuisines: ['south'] }), home({ slots: ['breakfast', 'dinner'] })]) {
      const p = src.makePlan(h, WEEK);
      p.week.days.forEach((d, i) => {
        for (const [slot, m] of Object.entries(d.meals)) {
          if (!m || m.shape === 'leftovers') continue;
          const v = mealView(p, i, slot as 'lunch')!;
          const last = cookSteps(v).at(-1)!.text;
          const base = mealBaseId(m);
          if (base) expect(last, `${i}:${slot} ${base}`).toMatch(WORD[base]!);
          else { own++; expect(last).not.toMatch(/^(Make fresh|Cook the rice|Fry fresh)/); }
        }
      });
    }
    expect(own).toBeGreaterThan(0);
  });
});

describe('just help me with tonight', () => {
  const pick = (h: Household, date: string) => {
    const c = tonightChoices({ household: h, date, never: {}, mood: 'all', have: haveWithoutPlan({}), ingredientsOf: catalogueIngredients });
    return [...c.home, ...c.fresh.map((f) => f.dish)].map((d) => d.id);
  };
  it('keeps to the diet, veg days included', () => {
    for (const mood of ['all', 'quick', 'light', 'spicy'] as const) {
      const c = tonightChoices({ household: home(), date: '2026-12-22', never: {}, mood, have: () => false, ingredientsOf: catalogueIngredients });
      expect(c.fresh.length, mood).toBeGreaterThan(0);
      for (const f of c.fresh) expect(typeOf.get(f.dish.id)).toBe('veg');
    }
    for (const id of pick(home({ diet: 'nonveg', veg_days: ['tue'] }), '2026-12-22')) expect(typeOf.get(id)).toBe('veg');
  });
  it('offers the household’s cuisines first', () => {
    const south = pick(home({ cuisines: ['south'] }), '2026-12-22');
    expect(south.length).toBeGreaterThan(0);
    for (const id of south) expect(dishes.find((d) => d.id === id)!.regions.some((r) => r === 'south' || r === 'pan_indian'), id).toBe(true);
  });
  it('never offers something that must soak overnight, and puts the household’s own region before pan-Indian dishes', () => {
    for (const h of [home(), home({ cuisines: ['south'] }), home({ cuisines: ['east'], diet: 'nonveg' })])
      for (const id of pick(h, '2026-12-22')) {
        const d = dishes.find((x) => x.id === id)!;
        expect(d.soak_overnight, id).toBe(false);
        if (h.cuisines.length) expect(d.regions, id).toContain(h.cuisines[0]);
      }
  });
  it('a pick becomes a dinner with its bread or rice', () => {
    const p = planFromToday(emptyPlanFor(WEEK), 1, 0, { dish_id: 'paneer-bhurji' });
    expect(p.week.days[1]!.meals.dinner).toMatchObject({ shape: 'plate', base_id: 'phulka', dish_id: 'paneer-bhurji' });
    expect(src.isUsable(p)).toBe(true);
  });
});

describe('changed answers mid-week', () => {
  it('keep what is past, cooked or eaten out, and re-plan the rest with repeats and ways put back', () => {
    const d0 = addRepeat(applyWay(VEG, { key: 'light', who: 'all', span: 'week', dropped: [], now: WEEK_START, day: null }), 'fish-curry', 'all', WEEK_START);
    const d: AppDoc = { ...d0, week: { ...d0.week, cooked: { '2:dinner': true }, out: { '3:breakfast': true } } };
    const south = home({ cuisines: ['south'], members: ['large'] });
    const n = replanWeek(d, src.makePlan(south, WEEK), { day: 2, minutes: 17 * 60 }); // Wednesday, 5 pm
    const was = d.week.plan!.week.days, is = n.week.plan!.week.days;
    expect(n.week.plan!.household).toEqual(south);
    expect(is.slice(0, 2)).toEqual(was.slice(0, 2));
    for (const slot of ['breakfast', 'lunch', 'dinner'] as const) expect(is[2]!.meals[slot], slot).toEqual(was[2]!.meals[slot]);
    expect(is[3]!.meals.breakfast).toEqual(was[3]!.meals.breakfast);
    expect(is[4]!.meals.dinner).toMatchObject({ dish_id: 'fish-curry' });
    expect(is[5]).not.toEqual(was[5]);
    expect(n.week.way?.key).toBe('light');
    expect(src.isUsable(n.week.plan!)).toBe(true);
  });
});

describe('no onion or garlic, for everyone', () => {
  const uses = (p: PlanState, id: string) => buildGroceryList(p, p.household).items.find((i) => i.id === id)?.useList ?? [];
  const jain = applyWay(VEG, { key: 'jain', who: 'all', span: 'week', dropped: [], now: WEEK_START, day: null }).week.plan!;

  it('the salad has onion in an ordinary week (the test relies on it)', () => {
    expect(uses(VEG.week.plan!, 'onion').some((u) => u.kind === 'side')).toBe(true);
  });
  it('buys none for a salad or sambar beside a meal without them', () => {
    const clean = (day: number, slot: string) => mealDishIds(jain.week.days[day]!.meals[slot as 'lunch']!).every((id) => !catalogueIngredients(id).some((x) => x === 'onion' || x === 'garlic'));
    expect(jain.week.days.some((d) => d.meals.lunch && mealDishIds(d.meals.lunch).some((id) => id.endsWith(NO_OG_SUFFIX)))).toBe(true);
    for (const id of ['onion', 'garlic'])
      for (const u of uses(jain, id)) if (u.kind === 'side') for (const s of u.slots) expect(clean(u.day, s), `${id} ${u.day}:${s}`).toBe(false);
    expect(src.total(jain)).toBeLessThan(src.total(VEG.week.plan!) + 1);
  });
  it('a vrat meal’s salad has none either', () => {
    const p = applyWay(VEG, { key: 'vrat', who: 'all', span: 'week', dropped: [], now: WEEK_START, day: 1 }).week.plan!;
    expect(Object.values(p.week.days[1]!.meals).some((m) => m && mealDishIds(m).some((id) => VRAT_MEALS.has(id)))).toBe(true);
    for (const id of ['onion', 'garlic']) expect(uses(p, id).filter((u) => u.kind === 'side' && u.day === 1)).toEqual([]);
  });
});

describe('the cook’s extra lines', async () => {
  const all = await Promise.all(LANGUAGES.map(async (l) => [l.code, await loadCookCatalogue(l.code)] as const));
  const notes = Object.entries(WAYS).filter(([k]) => k !== 'jain').flatMap(([k, w]) => Object.entries(w.me).filter(([, e]) => 'note' in e).map(([id]) => `${k}:${id}`)).sort();

  it.each(all.filter(([l]) => l !== 'en'))('%s: every line, note and "Want something specific?" dish, with no English', (lang, c) => {
    expect(Object.keys(c.notes ?? {}).sort()).toEqual(notes);
    const named = WANT_RECIPES.filter((r) => !r.id.endsWith(NO_OG_SUFFIX));
    if (lang !== 'hi') expect(named.filter((r) => !c.dishes?.[r.id]).map((r) => r.id)).toEqual([]);
    const meals = VEG.week.plan!;
    const recipe = { dish_id: '', on: true, serves: 2, ingredients: [], steps: [] };
    for (const [key, dish_id, note, by] of [['0:lunch', 'fish-curry', undefined, 'want'], ['0:lunch', 'kadhi-pakora', 'Kadhi without pakora for you', 'light'], ['0:lunch', 'aloo-gobi', 'x', 'jain']] as const) {
      const menu = src.cookDay(meals, 0);
      const id = menu.meals.find((m) => m.slot === 'lunch')!.dishes[0]!.id;
      const text = cookMessage(menu, lang, c, cookExtras(menu, 0, { [id]: { ...recipe, dish_id: id } as never }, [{ key, dish_id, by, ...(note ? { note } : {}) }]));
      expect(text).not.toMatch(/[A-Za-z{}]|undefined/);
    }
    const jain = applyWay(VEG, { key: 'jain', who: 'all', span: 'week', dropped: [], now: WEEK_START, day: null }).week.plan!;
    for (let i = 0; i < 7; i++) expect(cookMessage(src.cookDay(jain, i), lang, c)).not.toMatch(/[A-Za-z]/);
  });
});

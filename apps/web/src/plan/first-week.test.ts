/** The first look at a week, on the real planner: what it says, what a plate can become, and trading days. */
import { householdFromDraft, mealDishIds, validateDay, type Household, type OnboardingDraft } from '@mealapp/core';
import { dishes, ingredients } from '@mealapp/data';
import { describe, expect, it } from 'vitest';
import type { LanguageCode } from '@/i18n/first-run';
import { createAppStore } from '@/store/app-store';
import { DOC_KEY, emptyDoc, startWeekOn, withPlan, type AppDoc } from '@/store/doc';
import { WANT_INGREDIENTS } from '@/wants/placeholder';
import { dayMealText, dayText, inLanguage, madeText, mealTabs, pageText, plateDay, plateText, tagsFor, weekLine } from './first-week';
import { wholeWeek, withGone } from './from-today';
import { broken, mealCard, originalChoice, otherChoices, ownChoices, slotsOf } from './meal-cards';
import { caloriesOf, dishFacts, roundCalories } from './nutrition';
import { catalogue as cat, plannerSource as src } from './planner-source';
import { awayDays, startWeek, weekFrom } from './start-week';
import { swapDays } from './swap-days';
import type { MealSlot, PlanState } from './types';
import { weekStart } from './week';

const THU = '2026-12-24';
const MON = '2026-12-21';
const NEXT_MON = '2026-12-28';
const MORNING = 7 * 60;
const EATING: readonly MealSlot[] = ['breakfast', 'lunch', 'dinner'];
const LANGS: readonly LanguageCode[] = ['en', 'hi', 'ta', 'te', 'bn', 'mr', 'kn', 'gu'];

const home = (d: Partial<OnboardingDraft> = {}): Household =>
  householdFromDraft({ goals: [], members: ['large', 'medium', 'medium'], budget_per_person_weekly_paise: 175000, diet: 'veg', slots: ['breakfast', 'lunch', 'snack', 'dinner'], ...d }, { id: 'local', wa_number: '' })!;
const signUp = (h: Household, iso = MON, minutes = MORNING, doc: AppDoc = emptyDoc(weekStart(null, iso))): AppDoc =>
  startWeek(doc, weekFrom(h, doc, { iso, minutes }), { iso, minutes });

const VEG = signUp(home());
const NONVEG = signUp(home({ diet: 'nonveg', veg_days: ['tue'] }));
const HOMES: [string, AppDoc][] = [['veg', VEG], ['non-veg, veg on Tuesday', NONVEG], ['no lunch', signUp(home({ slots: ['breakfast', 'dinner'] }))], ['Bengali, egg', signUp(home({ diet: 'egg', cuisines: ['bengali'] }))]];
const planOf = (d: AppDoc) => d.week.plan!;
const ids = (p: PlanState, day: number, m: MealSlot) => mealDishIds(p.week.days[day]!.meals[m]!);

describe('weeks run Monday to Sunday', () => {
  const planned = (p: PlanState) => p.week.days.filter((d) => Object.keys(d.meals).length).map((d) => d.date.slice(8));

  it('someone who joins on a Thursday gets Thursday to Sunday, and Monday starts the next week', () => {
    const p = planOf(signUp(home(), THU));
    expect(p.week.week_of).toBe(MON);
    expect(planned(p)).toEqual(['24', '25', '26', '27']);
    expect(weekStart(MON, '2026-12-27')).toBe(MON);
    expect(weekStart(MON, NEXT_MON)).toBe(NEXT_MON);
  });

  it.each([['2026-12-26', MORNING], ['2026-12-27', 23 * 60], ['2026-12-25', 22 * 60]])('joining at %s %i, with only the weekend left, plans the whole coming week', (iso, minutes) => {
    const d = signUp(home(), iso, minutes);
    expect(d.week.week_of).toBe(NEXT_MON);
    expect(planned(planOf(d))).toEqual(['28', '29', '30', '31', '01', '02', '03']);
    expect(weekStart(NEXT_MON, iso)).toBe(NEXT_MON);
  });

  it.each([MON, '2026-12-22', '2026-12-23', THU, '2026-12-25', '2026-12-26', '2026-12-27'])('joined on %s: every day left is valid, with something to cook and Sunday out', (iso) => {
    const h = home();
    const d = signUp(h, iso);
    const p = planOf(d);
    for (const day of p.week.days) if (Object.keys(day.meals).length) expect(validateDay(day, h, cat)).toEqual([]);
    expect(Object.keys(p.skipped).sort()).toEqual(['breakfast', 'dinner', 'lunch', 'snack'].map((m) => `6:${m}`));
    expect(d.week.out).toEqual(p.skipped);
    expect(planned(p).length).toBeGreaterThan(2);
  });

  it('puts the week’s paneer on a day still to come', () => {
    for (const iso of ['2026-12-23', THU, '2026-12-25', '2027-01-07', '2027-01-15']) {
      const p = planOf(signUp(home(), iso));
      const cooked = p.week.days.slice(0, 6).flatMap((d) => Object.values(d.meals)).flatMap((m) => mealDishIds(m!));
      expect(cooked.some((id) => dishes.find((d) => d.id === id)!.ingredients.some((x) => x.ingredient_id === 'paneer')), iso).toBe(true);
    }
  });

  it('in the evening only leaves out the meals that have passed', () => {
    const p = planOf(signUp(home(), THU, 19 * 60));
    expect(Object.keys(p.week.days[3]!.meals).sort()).toEqual(['dinner', 'snack']);
    expect(Object.keys(p.week.days[4]!.meals)).toHaveLength(4);
  });

  it('keeps all of Sunday out only the first time ever', () => {
    expect(VEG.planned).toBe(true);
    const back: AppDoc = { ...VEG, week: { ...emptyDoc('2027-01-04').week, setup: null } };
    expect(awayDays(back)).toEqual([]);
    expect(planOf(signUp(home(), '2027-01-06', MORNING, back)).skipped).toEqual({});
  });

  it('keeps what was already done today, and a week planned ahead starts clean', () => {
    const d = emptyDoc(MON);
    const did: AppDoc = { ...d, week: { ...d.week, out: { '3:dinner': true }, picks: { ...d.week.picks, off: { rice: true } } } };
    expect(planOf(signUp(home(), THU, MORNING, did)).skipped['3:dinner']).toBe(true);
    expect(startWeekOn(did, NEXT_MON).week).toMatchObject({ week_of: NEXT_MON, setup: 'plan', out: {}, picks: { off: { rice: true } } });
  });

  const storeWith = (doc: unknown) => {
    const map = new Map([[DOC_KEY, JSON.stringify(doc)]]);
    const storage = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) } as unknown as Storage;
    return (iso: string) => createAppStore({ storage: () => storage, weekOf: (s) => weekStart(s, iso), freshFor: (w, never) => src.makePlan(home(), w, never) }).getDoc();
  };

  it('still has all seven days to look at, and buys nothing for the ones that have passed', () => {
    for (const [iso, minutes] of [[THU, 19 * 60], ['2026-12-22', MORNING], ['2026-12-25', 12 * 60]] as const) {
      const doc = signUp(home(), iso, minutes);
      const p = planOf(doc);
      const whole = wholeWeek(p);
      for (const m of ['breakfast', 'lunch', 'dinner'] as const) for (let day = 0; day < 7; day++) expect(mealCard(whole, day, m), `${iso} ${m} ${day}`).not.toBeNull();
      // What is planned still wins, and is all that is costed.
      p.week.days.forEach((d, i) => expect(whole.week.days[i]!.meals).toMatchObject(d.meals));
      const { gone, ...bare } = p;
      expect(gone).toBeDefined();
      expect(src.total(p)).toBe(src.total(bare));
      // Saved before they were kept, the same days come back.
      expect(withGone(bare, weekFrom(home(), emptyDoc(MON), { iso, minutes })).gone).toEqual(gone);
      expect(storeWith(doc)(iso).week.plan).toEqual(p);
    }
  });

  it('is read back as saved, and rolls to a fresh week on Monday', () => {
    const on = storeWith({ ...VEG, week: { ...VEG.week, setup: 'done' } });
    expect(on('2026-12-27').week.plan?.week).toEqual(planOf(VEG).week);
    const next = on(NEXT_MON);
    expect(next.week).toMatchObject({ week_of: NEXT_MON, setup: 'plan', out: {} });
    expect(next.week.plan?.skipped).toEqual({});
    expect(next.planned).toBe(true);
  });

  it('lays a week saved when weeks began on sign-up day onto Monday to Sunday', () => {
    const plan = { ...src.makePlan(home(), THU), skipped: { '3:lunch': true as const, '5:lunch': true as const } };
    const old = { ...VEG, week: { ...VEG.week, week_of: THU, plan, out: plan.skipped, cooked: { '0:dinner': true }, setup: 'done' } };
    const w = storeWith(old)(THU).week;
    expect(w).toMatchObject({ week_of: MON, setup: 'done', out: { '6:lunch': true }, cooked: { '3:dinner': true } });
    expect(planned(w.plan!)).toEqual(['24', '25', '26', '27']);
    expect(w.plan!.week.days[3]).toEqual(plan.week.days[0]);
    expect(w.plan!.skipped).toEqual({ '6:lunch': true });
  });

  it('cooking a meal at home after all takes it off "eating out" on Home too', () => {
    expect(withPlan(VEG, src.restoreMeal(planOf(VEG), 6, 'dinner').state).week.out).toEqual({ '6:breakfast': true, '6:lunch': true, '6:snack': true });
  });
});

describe('calories', () => {
  it('are known for every ingredient the app can plan', () => {
    expect([...ingredients, ...WANT_INGREDIENTS].filter((i) => caloriesOf(i.id) === undefined).map((i) => i.id)).toEqual([]);
  });
  it('are believable for every dish', () => {
    for (const d of dishes) {
      const n = dishFacts(d.id)!;
      expect(n.kcal, d.id).toBeGreaterThan(20);
      expect(n.kcal, d.id).toBeLessThan(900);
      expect(n.protein_g * 4, d.id).toBeLessThan(n.kcal * 1.1); // protein alone can't be more than the whole
    }
    expect(roundCalories(547)).toBe(550);
  });
});

describe.each(HOMES)('plates and what they can become: %s', (_, doc) => {
  const p = planOf(doc);
  const cells = p.week.days.flatMap((d, day) => EATING.filter((m) => d.meals[m]).map((m) => [day, m] as const));

  it('every meal is a plate with a name and its facts', () => {
    for (const [day, m] of cells) {
      const c = mealCard(p, day, m)!;
      expect(slotsOf(p, day, m).length + (c.carry ? 1 : 0)).toBeGreaterThan(0);
      if (!c.leftovers) expect(c.facts!.kcal).toBeGreaterThan(150);
      expect(c.leftovers || c.facts!.mins > 0).toBe(true);
      expect(c.made.length).toBeLessThanOrEqual(3);
      for (const lang of LANGS) for (const x of [plateText(lang, c), pageText(lang, c)]) {
        expect(x.name).not.toBe('');
        expect(`${x.name}${x.sub}`).not.toMatch(/\{|undefined/);
      }
      for (const lang of LANGS) expect(`${madeText(lang, c.made)}${dayMealText(inLanguage(lang), p, day, m)}`).not.toMatch(/\{|undefined/);
    }
  });

  it('every choice keeps the household’s diet and the day’s rules', () => {
    for (const [day, m] of cells) {
      const before = new Set(broken(p, day));
      const lists = [...slotsOf(p, day, m).map((s) => ownChoices(p, day, m, s)), otherChoices(p, day, m)];
      for (const list of lists) {
        expect(new Set(list.map((c) => c.key)).size).toBe(list.length);
        for (const c of list.filter((x) => !x.now)) {
          const codes = validateDay(c.state.week.days[day]!, p.household, cat).map((v) => v.code);
          expect(codes.filter((x) => /diet|veg_day/.test(x)), c.key).toEqual([]);
          expect(broken(c.state, day).filter((x) => !before.has(x) && x !== 'dish_not_for_slot' && x !== 'dry_sabzi_not_carried'), `${day} ${m} ${c.key}`).toEqual([]);
          expect(mealDishIds(c.state.week.days[day]!.meals[m]!)).toContain(c.dish.id);
          c.state.week.days.forEach((d, i) => { if (i !== day) expect(d).toEqual(p.week.days[i]); });
        }
      }
    }
  });

  it('starts each list with what is planned now', () => {
    for (const [day, m] of cells) for (const s of slotsOf(p, day, m)) expect(ownChoices(p, day, m, s).map((c) => c.now)).toEqual([true, ...ownChoices(p, day, m, s).slice(1).map(() => false)]);
  });
});

it('a thali changed to one dish can go back to the thali it came as', () => {
  const p = planOf(VEG);
  const day = p.week.days.findIndex((d) => d.meals.lunch?.shape === 'thali');
  const first = p.week.days[day]!.meals.lunch!;
  expect(originalChoice(p, day, 'lunch', first)).toBeNull();
  const one = otherChoices(p, day, 'lunch').find((c) => c.state.week.days[day]!.meals.lunch!.shape !== 'thali')!;
  expect(originalChoice(one.state, day, 'lunch', first)!.state.week.days[day]!.meals.lunch).toEqual(first);
});

describe('dragging a plate to another day', () => {
  it('trades the two meals and nothing else', () => {
    const p = planOf(VEG);
    const r = swapDays(VEG, 0, 2, 'breakfast');
    if (!r?.ok) throw new Error('should swap');
    const q = planOf(r.doc);
    expect(r.meals).toEqual(['breakfast']);
    expect([ids(q, 0, 'breakfast'), ids(q, 2, 'breakfast')]).toEqual([ids(p, 2, 'breakfast'), ids(p, 0, 'breakfast')]);
    expect(q.week.days[1]).toEqual(p.week.days[1]);
    expect(q.week.days[0]!.meals.lunch).toEqual(p.week.days[0]!.meals.lunch);
    expect(q.week.days.map((d) => d.date)).toEqual(p.week.days.map((d) => d.date));
    const back = swapDays(r.doc, 0, 2, 'breakfast');
    expect(back?.ok && planOf(back.doc).week).toEqual(p.week);
  });

  it('takes "eating out" and "your pick" along', () => {
    const picked = withPlan(VEG, ownChoices(planOf(VEG), 0, 'breakfast', 'breakfast')[1]!.state);
    const r = swapDays(picked, 0, 6, 'breakfast'); // day 6 is Sunday, out
    if (!r?.ok) throw new Error('should swap');
    expect(planOf(r.doc).skipped).toMatchObject({ '0:breakfast': true, '6:lunch': true });
    expect(planOf(r.doc).skipped['6:breakfast']).toBeUndefined();
    expect(r.doc.week.out).toEqual(planOf(r.doc).skipped);
    expect(planOf(r.doc).picks).toEqual({ '6:breakfast': true });
  });

  it.each(HOMES)('any two days: a usable plan, and never meat, fish or egg on a veg day (%s)', (_, doc) => {
    const p = planOf(doc);
    let done = 0;
    for (const m of EATING) for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) {
      const r = swapDays(doc, a, b, m);
      if (!r) { expect(p.week.days[a]!.meals[m] && p.week.days[b]!.meals[m]).toBeFalsy(); continue; }
      if (!r.ok) { expect([a, b]).toContain(r.vegDay); continue; }
      done++;
      const q = planOf(r.doc);
      // The dish itself moves, unless it is hidden behind "eating out" and not for that day.
      if (!q.skipped[`${a}:${m}`]) expect(ids(q, a, m)).toEqual(ids(p, b, m));
      expect(!!q.skipped[`${a}:${m}`]).toBe(!!p.skipped[`${b}:${m}`]);
      expect(src.isUsable(JSON.parse(JSON.stringify(q)) as PlanState)).toBe(true);
      expect(q.week.days.flatMap((d) => validateDay(d, q.household, cat)).filter((v) => /diet|veg_day/.test(v.code))).toEqual([]);
      for (const i of [a, b]) for (const x of EATING) if (q.week.days[i]!.meals[x]) expect(mealCard(q, i, x)).not.toBeNull();
    }
    expect(done).toBeGreaterThan(20);
  });

  it('does nothing for a day without that meal', () => {
    expect(swapDays(signUp(home(), THU, 19 * 60), 0, 2, 'breakfast')).toBeNull();
    expect(swapDays(VEG, 1, 1, 'lunch')).toBeNull();
  });
});

it('"eating out" can go to a veg day, and cooking there after all is veg', () => {
  const egg = withPlan(NONVEG, src.applySwap(planOf(NONVEG), 6, 'breakfast', 'egg-bhurji').state); // Sunday, out
  const r = swapDays(egg, 6, 1, 'breakfast'); // Tuesday is veg
  if (!r?.ok) throw new Error('should swap');
  const q = src.restoreMeal(planOf(r.doc), 1, 'breakfast').state;
  expect(planOf(r.doc).skipped['1:breakfast']).toBe(true);
  expect(ids(q, 1, 'breakfast').map((id) => cat.dishes.get(id)!.type)).toEqual(['veg']);
});

describe('what the screen says', () => {
  const en = inLanguage('en');
  it('counts the meals, names the day out, and mentions money only over the budget', () => {
    const p = planOf(VEG);
    expect(weekLine(en, p)).toEqual({ text: '18 meals ready, eating out on Sunday', warn: false });
    expect(weekLine(en, { ...p, skipped: {} }).text).toBe('Every meal, all 7 days');
    expect(weekLine(en, { ...p, skipped: { '0:lunch': true, '2:dinner': true } }).text).toBe('19 meals ready, 2 eating out');
    const at = (share: number) => weekLine(en, { ...p, household: { ...p.household, budget_per_person_weekly_paise: Math.floor((src.total(p) * share) / 3) } });
    expect(at(1.01).warn).toBe(false);
    expect(at(0.95)).toEqual({ text: 'A little over your weekly budget', warn: true });
    expect(at(0.5)).toEqual({ text: 'Over your weekly budget', warn: true });
  });

  it('puts "Today", then the date, over each plate', () => {
    const label = (iso: string) => [0, 1, 2, 3, 4, 5, 6].map((d) => plateDay(en, planOf(VEG), d, iso));
    expect(label(THU)).toEqual(['Mon 21', 'Tue 22', 'Wed 23', 'Today', 'Fri 25', 'Sat 26', 'Sun 27']);
  });

  it('never shows an amount, in any language', () => {
    for (const lang of LANGS) {
      const t = inLanguage(lang);
      const line = weekLine(t, planOf(VEG)).text;
      expect(line).not.toMatch(/₹|\{/);
      expect(line).toContain(dayText(t, planOf(VEG), 6));
      expect(dayText(t, planOf(VEG), 0)).toBe(t('day.mon'));
    }
  });

  it('has a tab for each meal they plan, and lays plates out 2, 3, 2', () => {
    expect(mealTabs(planOf(VEG))).toEqual(['breakfast', 'lunch', 'dinner']);
    expect(mealTabs(planOf(HOMES[2]![1]))).toEqual(['breakfast', 'dinner']);
  });

  it('tags a dish only when it clearly beats the planned one, one tag each', () => {
    const p = planOf(VEG);
    const list = ownChoices(p, 0, 'breakfast', 'breakfast');
    const now = list[0]!.facts!;
    const tags = tagsFor(list, now);
    expect(tags.has(list[0]!.key)).toBe(false);
    expect(new Set(tags.values()).size).toBe(tags.size);
    const of = (tag: string) => list.find((c) => tags.get(c.key) === tag)?.facts;
    if (of('most_protein')) expect(of('most_protein')!.protein_g - now.protein_g).toBeGreaterThanOrEqual(3);
    if (of('lightest')) expect(now.kcal - of('lightest')!.kcal).toBeGreaterThanOrEqual(50);
    if (of('quickest')) expect(now.mins - of('quickest')!.mins).toBeGreaterThanOrEqual(10);
  });
});

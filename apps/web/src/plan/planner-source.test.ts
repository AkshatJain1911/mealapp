import { ALL_WEEKDAYS, addDays, cuisineFit, householdFromDraft, mealDishIds, validateDay, validateWeek, weekdayOf, type Household, type MealSlot, type OnboardingDraft } from '@mealapp/core';
import { dishes } from '@mealapp/data';
import { describe, expect, it } from 'vitest';
import { LEFTOVERS_ID, catalogue as cat, plannerSource as src } from './planner-source';
import type { PlanState, SwapSlot } from './types';
import { budgetLevel, dayMeta, lunchModel, lunchText, mealRows, soakFor, subtitle, swapHeader } from './view';
import { DISH_VISUALS } from './visuals';
import { dayName, dayOfWeekday, dayShort, placeIn, weekStart, weekToPlan, weekdayAt } from './week';

const WEEK = '2026-12-28';
const SLOTS: readonly SwapSlot[] = ['breakfast', 'dal', 'sabzi', 'snack', 'dinner'];
const ALL: MealSlot[] = ['breakfast', 'lunch', 'snack', 'dinner'];

const home = (d: Partial<OnboardingDraft> = {}): Household =>
  householdFromDraft({ goals: [], members: ['large', 'medium', 'medium'], budget_per_person_weekly_paise: 175000, diet: 'veg', slots: ALL, ...d }, { id: 'local', wa_number: '' })!;

const HOMES: [string, Household][] = [
  ['veg flat of three', home()],
  ['egg, one person', home({ diet: 'egg', members: ['large'], veg_days: ['tue'] })],
  ['non-veg, Tuesday and Saturday off', home({ diet: 'nonveg', veg_days: ['tue', 'sat'] })],
  ['non-veg only on Sunday', home({ diet: 'nonveg', veg_days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'] })],
  ['Maharashtrian, non-veg', home({ diet: 'nonveg', cuisines: ['maharashtrian'] })],
  ['South Indian and Bengali', home({ cuisines: ['south_indian', 'bengali'] })],
  ['no lunch', home({ diet: 'nonveg', slots: ['breakfast', 'dinner'] })],
  ['dinner only', home({ slots: ['dinner'] })],
  ['no dinner', home({ slots: ['breakfast', 'lunch', 'snack'] })],
  ['breakfast and snack only', home({ slots: ['breakfast', 'snack'] })],
  ['tight budget, five people', home({ members: ['large', 'large', 'medium', 'medium', 'small'], budget_per_person_weekly_paise: 60000 })],
];

const typesOn = (s: PlanState, i: number) =>
  Object.values(s.week.days[i]!.meals).flatMap((m) => (m ? mealDishIds(m) : [])).map((id) => cat.dishes.get(id)!.type);

/** Rules broken anywhere in the week. A dry sabzi left alone at lunch is the one a user may choose. */
const broken = (s: PlanState) => s.week.days.flatMap((d) => validateDay(d, s.household, cat)).filter((v) => v.code !== 'dry_sabzi_not_carried');

describe.each(HOMES)('a real week: %s', (_, h) => {
  const plan = src.makePlan(h, WEEK);

  it('is a valid week with exactly the meals they asked for', () => {
    expect(validateWeek(plan.week, h, cat)).toEqual([]);
    for (const d of plan.week.days) expect(Object.keys(d.meals).sort()).toEqual([...h.slots].sort());
    expect(src.isUsable(JSON.parse(JSON.stringify(plan)) as PlanState)).toBe(true);
  });

  it('has something to show for every meal, with no blanks in the text', () => {
    for (let i = 0; i < 7; i++) {
      const rows = mealRows(plan, i);
      const card = lunchModel(plan, i);
      const shown = [...rows.before, ...rows.after];
      expect(shown.length + (card ? 1 : 0)).toBe(h.slots.length);
      expect(lunchText(plan, i)).not.toBe('');
      const text = [dayMeta(plan, i), ...shown.flatMap((r) => [r.name, r.meta]), card?.label, card?.sides].join(' | ');
      expect(text).not.toMatch(/undefined|null|NaN|\{|with hot $|\(/);
      for (const slot of SLOTS) if (src.dayDishes(plan, i)[slot]) expect(swapHeader(plan, i, slot)).not.toBeNull();
    }
  });

  it('stays valid through swaps, shuffles, skips and "never", with honest price differences', () => {
    let s = plan;
    let seed = 7;
    const rand = (n: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
    for (let step = 0; step < 60; step++) {
      const day = rand(7);
      const slot = SLOTS[rand(5)]!;
      const cur = src.dayDishes(s, day)[slot];
      const what = rand(4);
      if (what === 0) s = src.shuffleDay(s, day).state;
      else if (!cur) continue;
      else if (what === 1) {
        const r = src.neverSuggest(s, day, slot);
        s = r.state;
        if (r.effect.type === 'never' && r.effect.replacement) {
          const id = r.effect.removed.id;
          for (let i = 0; i < 7; i++) for (const x of SLOTS) expect(src.dayDishes(s, i)[x]?.id).not.toBe(id);
        }
      } else {
        const alts = src.getAlternatives(s, day, slot);
        if (!alts.length) continue;
        const a = alts[rand(alts.length)]!;
        const r = src.applySwap(s, day, slot, a.dish.id);
        expect(src.total(r.state) - src.total(s)).toBe(a.delta_paise);
        expect(r.effect.type === 'swap' && r.effect.dish.id).toBe(a.dish.id);
        expect(Object.keys(r.state.picks).some((k) => k.startsWith(`${day}:`) && src.dayDishes(r.state, day)[k.split(':')[1] as SwapSlot]?.id === a.dish.id)).toBe(true);
        s = r.state;
      }
      expect(broken(s)).toEqual([]);
    }
  });
});

describe('the answers change the plan', () => {
  it('meat, fish and egg never fall on the days marked off', () => {
    for (let w = 0; w < 12; w++) {
      const h = home({ diet: 'nonveg', veg_days: ['tue', 'sat'] });
      const s = src.makePlan(h, addDays(WEEK, 7 * w));
      s.week.days.forEach((d, i) => {
        if (['tue', 'sat'].includes(weekdayOf(d.date))) expect(new Set(typesOn(s, i))).toEqual(new Set(['veg']));
      });
      expect(s.week.days.some((_, i) => typesOn(s, i).includes('nonveg'))).toBe(true);
      // Nor can they be swapped in.
      for (const slot of SLOTS) for (const a of src.getAlternatives(s, 1, slot)) expect(cat.dishes.get(a.dish.id)?.type ?? 'veg').toBe('veg');
    }
  }, 20_000); // twelve weeks: about 5 s

  // Not five times one person: small households still buy whole packs.
  it('more people cost more, and the subtitle and budget are theirs', () => {
    const one = src.makePlan(home({ members: ['large'] }), WEEK);
    const five = src.makePlan(home({ members: ['large', 'large', 'large', 'medium', 'small'] }), WEEK);
    expect(src.total(five)).toBeGreaterThan(src.total(one) * 1.5);
    expect(subtitle(one, one.household)).toBe('28 Dec to 3 Jan, 1 person, veg');
    expect(budgetLevel(five)).toBe('ok');
    expect(budgetLevel(five, { ...five.household, budget_per_person_weekly_paise: Math.floor(src.total(five) / 5.2) })).toBe('little');
  });

  it('a different week is a different plan; the same week is the same one', () => {
    const h = home();
    expect(src.makePlan(h, WEEK)).toEqual(src.makePlan(h, WEEK));
    expect(src.makePlan(h, addDays(WEEK, 7)).week.days.map((d) => d.meals)).not.toEqual(src.makePlan(h, WEEK).week.days.map((d) => d.meals));
  });

  it('dishes on the "never" list stay out of new weeks', () => {
    const h = home();
    const ids = src.makePlan(h, WEEK).week.days.flatMap((d) => Object.values(d.meals).flatMap((m) => (m ? mealDishIds(m) : [])));
    const never = Object.fromEntries([...new Set(ids)].slice(0, 6).concat(LEFTOVERS_ID).map((id) => [id, true as const]));
    const s = src.makePlan(h, WEEK, never);
    for (const d of s.week.days) for (const m of Object.values(d.meals)) {
      expect(m!.shape).not.toBe('leftovers');
      for (const id of mealDishIds(m!)) expect(never[id]).toBeUndefined();
    }
  });

  it('plans something even when every dish is on the "never" list', () => {
    const s = src.makePlan(home(), WEEK, Object.fromEntries(dishes.map((d) => [d.id, true as const])));
    expect(s.week.days).toHaveLength(7);
  });
});

describe('details', () => {
  it('skipping a meal takes its shopping off, and adding it back restores the total', () => {
    const s = src.makePlan(home(), WEEK);
    const off = src.skipMeal(s, 0, 'lunch').state;
    expect(src.total(off)).toBeLessThan(src.total(s));
    expect(src.total(src.restoreMeal(off, 0, 'lunch').state)).toBe(src.total(s));
  });

  it('says what to soak the night before, for whichever meal needs it', () => {
    let seen = 0;
    for (let w = 0; w < 8; w++) {
      const s = src.makePlan(home(), addDays(WEEK, 7 * w));
      for (let i = 0; i < 6; i++) {
        const needs = Object.values(s.week.days[i + 1]!.meals).some((m) => m && mealDishIds(m).some((id) => cat.dishes.get(id)!.soak_overnight));
        const soak = soakFor(s, i);
        expect(soak !== null).toBe(needs);
        if (soak) { seen++; expect(soak.what).toMatch(/^the [a-z]/); }
      }
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('every dish has its own drawing', () => {
    expect(dishes.filter((d) => !DISH_VISUALS[d.id]).map((d) => d.id)).toEqual([]);
    expect(Object.keys(DISH_VISUALS).filter((id) => !cat.dishes.has(id))).toEqual([]);
  });

  it('names the day’s theme only when the day serves it', () => {
    const snacks = src.makePlan(home({ slots: ['breakfast', 'snack'] }), WEEK);
    expect(dayMeta(snacks, 0)).not.toContain('Dal-chawal');
    expect(dayMeta(src.makePlan(home(), WEEK), 0)).toContain('Dal-chawal');
  });

  it('rejects a damaged saved plan', () => {
    const s = src.makePlan(home(), WEEK);
    const bad = JSON.parse(JSON.stringify(s)) as PlanState;
    (bad.week.days[2]!.meals.breakfast as { dish_id: string }).dish_id = 'gone';
    expect(src.isUsable(bad)).toBe(false);
  });

  it('runs weeks Monday to Sunday, and plans the next one from the weekend on', () => {
    const THU = '2026-12-31';
    expect(weekStart(null, THU)).toBe('2026-12-28'); // nothing saved: this calendar week
    expect(weekStart('nonsense', THU)).toBe('2026-12-28');
    expect(weekStart('2026-12-28', '2027-01-03')).toBe('2026-12-28');
    expect(weekStart('2026-12-28', '2027-01-04')).toBe('2027-01-04');
    expect(weekStart('2026-12-28', '2027-01-25')).toBe('2027-01-25');
    expect(weekStart('2027-01-04', '2027-01-02')).toBe('2027-01-04'); // planned on Saturday for the coming week
    expect(weekStart(THU, THU)).toBe('2026-12-28');
    expect(weekToPlan({ iso: THU, minutes: 1400 })).toBe('2026-12-28');
    expect(weekToPlan({ iso: '2027-01-01', minutes: 1000 })).toBe('2026-12-28');
    expect(weekToPlan({ iso: '2027-01-01', minutes: 1350 })).toBe('2027-01-04'); // Friday's dinner has passed
    expect(weekToPlan({ iso: '2027-01-02', minutes: 0 })).toBe('2027-01-04');
    expect(placeIn(WEEK, { iso: '2026-12-26', minutes: 900 })).toEqual({ day: 0, minutes: 0, ahead: 2 });
    expect(placeIn(WEEK, { iso: THU, minutes: 900 })).toEqual({ day: 3, minutes: 900, ahead: 0 });
    expect([0, 1, 2, 3, 4, 5, 6].map((d) => dayShort(THU, d))).toEqual(['Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed']);
    expect(dayName(THU, 3)).toBe('Sunday');
    for (let w = 0; w < 7; w++) expect(weekdayAt(THU, dayOfWeekday(THU, w))).toBe(w);
  });
});

describe('the cuisine choice', () => {
  it('not answering is the same household as a bit of everything, so a saved plan is kept', () => {
    expect(JSON.stringify(home({ cuisines: [] }))).toBe(JSON.stringify(home()));
  });

  it('lists swaps from the chosen kitchen, then its region, then the rest of India', () => {
    // No themes: a day's theme is kept ahead of the cuisine.
    const h: Household = { ...home({ cuisines: ['maharashtrian'] }), themes: Object.fromEntries(ALL_WEEKDAYS.map((d) => [d, null])) };
    const plan = src.makePlan(h, WEEK);
    const seen = new Set<number>();
    plan.week.days.forEach((_, day) => {
      const fits = src.getAlternatives(plan, day, 'sabzi').map((a) => cuisineFit(cat.dishes.get(a.dish.id)!, h));
      expect(fits).toEqual([...fits].sort((a, b) => b - a));
      fits.forEach((x) => seen.add(x));
    });
    expect(seen.has(-1) && seen.has(-2)).toBe(true);
  });

  it('shuffles within the chosen region', () => {
    const h = home({ cuisines: ['maharashtrian'] });
    let plan = src.makePlan(h, WEEK);
    const inRegion = () => plan.week.days.flatMap((d) => Object.values(d.meals).flatMap((m) => mealDishIds(m))).every((id) => cuisineFit(cat.dishes.get(id)!, h) > -2);
    expect(inRegion()).toBe(true);
    for (let i = 0; i < 7; i++) plan = src.shuffleDay(plan, i % 5).state;
    expect(inRegion()).toBe(true);
  });
});

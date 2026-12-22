import { householdFromDraft, type MealSlot, type OnboardingDraft } from '@mealapp/core';
import { accompaniments, bases, dishes } from '@mealapp/data';
import { describe, expect, it } from 'vitest';
import { loadCookCatalogue, type CookCatalogue } from '@/i18n/cook';
import { LANGUAGES } from '@/i18n/first-run';
import { cookAmount, cookMessage, whatsappUrl } from './cook-message';
import { plannerSource as src } from './planner-source';

const ALL: MealSlot[] = ['breakfast', 'lunch', 'snack', 'dinner'];
const home = (d: Partial<OnboardingDraft> = {}) =>
  householdFromDraft({ goals: [], members: ['large', 'medium', 'medium'], budget_per_person_weekly_paise: 175000, diet: 'veg', slots: ALL, ...d }, { id: 'local', wa_number: '' })!;
const HOMES = [
  home(), home({ diet: 'nonveg', members: ['large'], veg_days: ['tue'] }), home({ diet: 'egg', slots: ['dinner'] }),
  home({ members: ['large', 'large', 'medium', 'medium', 'small'], diet: 'nonveg' }),
];
const PLANS = HOMES.flatMap((h) => ['2026-12-28', '2027-05-31', '2027-08-02'].map((w) => src.makePlan(h, w)));
const catalogues = await Promise.all(LANGUAGES.map(async (l) => [l.code, await loadCookCatalogue(l.code)] as const));
const of = (code: string): CookCatalogue => catalogues.find(([l]) => l === code)![1];

describe.each(catalogues)('the cook’s message in %s', (lang, c) => {
  it('has a name for every dish, base and side', () => {
    if (lang === 'en' || lang === 'hi') return; // from the dataset
    expect(dishes.filter((d) => !c.dishes?.[d.id]).map((d) => d.id)).toEqual([]);
    expect(bases.filter((b) => !c.bases?.[b.id]).map((b) => b.id)).toEqual([]);
    expect(accompaniments.filter((a) => !c.sides?.[a.id]).map((a) => a.id)).toEqual([]);
  });

  it('covers the same ingredients and placeholders as English', () => {
    expect(Object.keys(c.ingredients).sort()).toEqual(Object.keys(of('en').ingredients).sort());
    const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const [k, v] of Object.entries(of('en').text)) expect(holes(c.text[k as keyof typeof c.text]), k).toEqual(holes(v));
  });

  it('writes every day with no blanks, no stray English, and short enough for a link', () => {
    for (const p of PLANS)
      for (let i = 0; i < 7; i++) {
        const text = cookMessage(src.cookDay(p, i), lang, c);
        expect(text).not.toMatch(/undefined|null|NaN|[{}]|\(\)|\n\n\n/);
        if (lang !== 'en') expect(text).not.toMatch(/[A-Za-z]/);
        expect(whatsappUrl(text).length).toBeLessThan(13_500);
      }
  });
});

describe('what the cook is told', () => {
  const plan = PLANS[0]!;
  const en = (p: typeof plan, i: number) => cookMessage(src.cookDay(p, i), 'en', of('en'));
  const carried = plan.week.days.findIndex((_, i) => src.dayDishes(plan, i).carry);

  it('a sabzi for both meals is weighed once, at lunch, and heated at dinner', () => {
    const { meals } = src.cookDay(plan, carried);
    const lunch = meals.find((m) => m.slot === 'lunch')!.dishes.find((d) => d.both)!;
    const dinner = meals.find((m) => m.slot === 'dinner')!.dishes[0]!;
    expect([lunch.reheat, dinner.reheat, dinner.id]).toEqual([false, true, lunch.id]);
    expect(en(plan, carried)).toContain('Make enough for lunch and dinner');
    expect(en(plan, carried)).toContain('From lunch, just heat it');
  });

  it('without lunch it is cooked fresh at dinner, for one meal', () => {
    const s = src.skipMeal(plan, carried, 'lunch').state;
    expect(src.cookDay(s, carried).meals.map((m) => m.slot)).toEqual(['breakfast', 'snack', 'dinner']);
    expect(en(s, carried)).not.toMatch(/just heat it|lunch and dinner/);
  });

  it('counts phulkas at 30 g of atta each', () => {
    // 1 + 0.85 + 0.85 eaters at 90 g = 243 g.
    expect(src.cookDay(plan, carried).meals.find((m) => m.slot === 'dinner')!.base).toMatchObject({ id: 'phulka', count: 9 });
  });

  it('says to soak the evening before exactly when the plan screen does', () => {
    let soaked = 0;
    for (const p of PLANS)
      for (let i = 0; i < 7; i++) {
        const day = src.cookDay(p, i);
        expect(day.soak.length > 0).toBe(src.soakTonight(p, i) !== null);
        if (day.soak.length) { soaked++; expect(en(p, i)).toContain('Soak tonight for tomorrow'); }
      }
    expect(soaked).toBeGreaterThan(0);
  });

  it('flags the household’s veg day, and only that day', () => {
    const p = PLANS[3]!;
    expect([0, 1, 2, 3, 4, 5, 6].filter((i) => en(p, i).includes('Only veg today'))).toEqual([1]);
  });

  it('rounds to kitchen amounts', () => {
    const t = of('en').text;
    const a = (id: string, qty: number, unit: 'g' | 'ml' | 'piece') => cookAmount({ id, qty, unit }, t);
    expect([a('rice', 243, 'g'), a('potato', 1234, 'g'), a('potato', 996, 'g'), a('milk', 612, 'ml')]).toEqual(['240 g', '1.25 kg', '1 kg', '600 ml']);
    expect([a('eggs', 2.7, 'piece'), a('coconut', 0.27, 'piece'), a('coconut', 1.5, 'piece'), a('chana-dal', 6, 'g')]).toEqual(['3', '½', '1½', null]);
  });
});

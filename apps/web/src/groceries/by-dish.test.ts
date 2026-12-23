import { describe, expect, it } from 'vitest';
import type { Household } from '@mealapp/core';
import { plannerSource as src } from '@/plan/planner-source';
import { buildGroceryList } from './build-list';
import { SIDES, byDish, needText, whenText } from './by-dish';

const household = (diet: Household['diet']): Household => ({
  id: 'web', wa_number: '', members: ['large', 'medium', 'medium'], slots: ['breakfast', 'lunch', 'snack', 'dinner'], diet, cuisines: [], budget_per_person_weekly_paise: 175000,
});

describe('the list by dish', () => {
  for (const diet of ['veg', 'nonveg'] as const) {
    const plan = src.makePlan(household(diet), '2026-12-28');
    const list = buildGroceryList(plan, plan.household);
    const dishes = byDish(list);

    it(`${diet}: has every dish of the week once, in the order it is eaten`, () => {
      const eaten = plan.week.days.flatMap((d) => Object.values(d.meals).flatMap((m) => (!m || m.shape === 'leftovers' ? [] : m.shape === 'thali' ? [m.dal_id, m.sabzi_id] : [m.dish_id])));
      expect(dishes.filter((d) => d.id !== SIDES).map((d) => d.id).sort()).toEqual([...new Set(eaten)].sort());
      const starts = dishes.filter((d) => d.id !== SIDES).map((d) => d.when[0]!.day);
      expect(starts).toEqual([...starts].sort((a, b) => a - b));
    });

    it(`${diet}: leaves no item out, and never says a dish needs more than the week does`, () => {
      const seen = new Set(dishes.flatMap((d) => [...d.lines, ...d.basics].map((l) => l.item.id)));
      expect([...list.items, ...list.basics].filter((i) => !seen.has(i.id))).toEqual([]);
      for (const l of dishes.flatMap((d) => d.lines)) {
        expect(l.need, l.item.id).toBeGreaterThan(0);
        expect(l.need, l.item.id).toBeLessThanOrEqual(l.item.need + 1e-6);
      }
    });
  }

  it('says when it is eaten, and amounts as a kitchen would', () => {
    const at = (when: { day: number; slots: ('lunch' | 'dinner')[] }[]) => whenText({ id: 'x', when, lines: [], basics: [] });
    expect(at([{ day: 0, slots: ['lunch', 'dinner'] }])).toBe('Monday lunch and dinner');
    expect(at([{ day: 0, slots: ['dinner'] }, { day: 3, slots: ['lunch'] }])).toBe('Monday dinner and Thursday lunch');
    expect([needText(37, 'g'), needText(412, 'g'), needText(3.4, 'g'), needText(1260, 'g'), needText(2.2, 'piece')]).toEqual(['35 g', '410 g', '3 g', '1.3 kg', '3 pieces']);
  });
});

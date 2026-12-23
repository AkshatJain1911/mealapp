/** The grocery list seen from the cooking side: each dish of the week, and what it takes. Pure. */
import type { MealSlot } from '@mealapp/core';
import type { BaseUnit } from '@mealapp/data';
import { WEEKDAYS_EN } from '@/i18n/plan';
import { gt } from '@/i18n/groceries';
import { amount } from './catalog';
import { joinAnd } from './text';
import type { GroceryItem, GroceryList } from './types';

export interface DishLine {
  item: GroceryItem;
  /** How much of it this dish takes in the week, as bought, in the item's unit. */
  need: number;
  /** Other dishes that share the same packs. */
  others: number;
}

export interface DishNeed {
  /** The dish's id, or SIDES. */
  id: string;
  /** Each time it is eaten, in order. */
  when: readonly { day: number; slots: readonly MealSlot[] }[];
  /** Things to buy, biggest part of the dish first. */
  lines: DishLine[];
  /** Oil, salt and masalas it takes: left out unless added. */
  basics: DishLine[];
}

/** Dahi, salad and papad come with lunch, whatever is cooked. */
export const SIDES = 'sides';
/** These belong to the dish they come with: sambar with idli, chutney with a chilla. */
const PAIRED = new Set(['sambar', 'coconut-chutney', 'green-chutney']);
const SLOTS: readonly MealSlot[] = ['breakfast', 'lunch', 'snack', 'dinner'];

export function byDish(list: GroceryList): DishNeed[] {
  const all = [...list.items, ...list.basics];
  // Who eats what when, to give a base (rice, phulka) and a pairing to the dishes on the same plate.
  const at = new Map<string, Set<string>>();
  const when = new Map<string, Map<number, Set<MealSlot>>>();
  const mark = (id: string, day: number, slots: readonly MealSlot[]) => {
    const days = when.get(id) ?? new Map<number, Set<MealSlot>>();
    const set = days.get(day) ?? new Set<MealSlot>();
    slots.forEach((s) => set.add(s));
    when.set(id, days.set(day, set));
  };
  for (const i of all) for (const u of i.useList ?? []) {
    if (u.kind !== 'dish') continue;
    mark(u.id, u.day, u.slots);
    for (const s of u.slots) at.set(`${u.day}:${s}`, (at.get(`${u.day}:${s}`) ?? new Set()).add(u.id));
  }

  const needs = new Map<string, Map<string, number>>();
  /** What goes into the dish itself, not the rice or sambar beside it: `dish item`. */
  const own = new Set<string>();
  for (const i of all) for (const u of i.useList ?? []) {
    let to: string[];
    if (u.kind === 'dish') {
      to = [u.id];
      own.add(`${u.id} ${i.id}`);
    }
    else if (u.kind === 'side' && !PAIRED.has(u.id)) {
      to = [SIDES];
      mark(SIDES, u.day, u.slots);
    } else to = [...new Set(u.slots.flatMap((s) => [...(at.get(`${u.day}:${s}`) ?? [])]))];
    for (const id of to) {
      const m = needs.get(id) ?? new Map<string, number>();
      needs.set(id, m.set(i.id, (m.get(i.id) ?? 0) + (u.qty ?? 0)));
    }
  }

  const sharedBy = new Map<string, number>();
  for (const m of needs.values()) for (const id of m.keys()) sharedBy.set(id, (sharedBy.get(id) ?? 0) + 1);
  // The dish's main thing first, and what it is served with last.
  const size = (l: DishLine) => (l.item.unit === 'piece' ? l.need * 50 : l.need);
  const linesOf = (id: string, items: readonly GroceryItem[]): DishLine[] =>
    items.flatMap((item) => {
      const need = needs.get(id)?.get(item.id);
      return need === undefined ? [] : [{ item, need, others: sharedBy.get(item.id)! - 1 }];
    }).sort((a, b) => Number(own.has(`${id} ${b.item.id}`)) - Number(own.has(`${id} ${a.item.id}`)) || size(b) - size(a));

  const out = [...needs.keys()].map((id): DishNeed => ({
    id,
    when: [...when.get(id)!].sort((a, b) => a[0] - b[0]).map(([day, slots]) => ({ day, slots: SLOTS.filter((s) => slots.has(s)) })),
    lines: linesOf(id, list.items),
    basics: linesOf(id, list.basics),
  }));
  const first = (d: DishNeed) => (d.id === SIDES ? 1000 : d.when[0]!.day * 10 + SLOTS.indexOf(d.when[0]!.slots[0]!));
  return out.sort((a, b) => first(a) - first(b));
}

/** "Monday lunch and dinner", "Monday dinner and Thursday lunch"; "4 days" when there are many. */
export function whenText(d: DishNeed): string {
  if (d.when.length > 2) return gt('dish.days', { n: d.when.length });
  return joinAnd(d.when.map((w) => `${WEEKDAYS_EN[w.day]!} ${joinAnd(w.slots.map((s) => gt(`slot.${s}`)))}`));
}

/** An amount to cook with, rounded to what a kitchen would say: 37 g is "35 g", 412 g is "410 g". */
export function needText(need: number, unit: BaseUnit): string {
  if (unit === 'piece') return amount(Math.max(1, Math.ceil(need - 1e-9)), unit);
  const step = need < 10 ? 1 : need < 100 ? 5 : 10;
  return amount(Math.max(1, Math.round(need / step) * step), unit);
}

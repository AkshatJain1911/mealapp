/**
 * What the plan needs against what the household has: the ONE place Week, Groceries and Home get
 * "to buy", "how much", "for which meal" and "what's spare" from. Pure: no React, no storage.
 *
 * Before ordering (nothing sent or bought), the comparison is with the baseline: the list as it was
 * when the week was planned. A change that adds an item, or needs more packs of one, is "added"; an
 * item the plan no longer needs at all is "removed". The list itself is the full need.
 *
 * After ordering, what is covered is what was bought plus what was sent and not yet answered. Sent
 * packs cover only until the user answers: "Not yet" removes them from the order, and they come back
 * here as to-buy. Everything is in real quantities: if two dishes use cauliflower and one goes, the
 * need drops, and so does what is left to buy.
 *
 * Spare (after ordering only): packs bought for the plan that the plan no longer needs, in whole
 * packs, so the normal leftover of a 5 kg atta bag is never called spare. Sent-but-unconfirmed packs
 * are never spare. "For the plan" means up to what the plan needed when the main order went out (the
 * baseline), so extra packs the user chose to buy aren't called spare either.
 */
import { isBasic, spoils } from '@/home/dishes';
import { WEEKDAYS_EN } from '@/i18n/plan';
import type { PlanState } from '@/plan/types';
import type { Baseline, Order } from '@/store/doc';
import { CATALOGUE, usesText, type Use } from './build-list';
import { displayOf, packLabels } from './catalog';
import { cheapest, isOn, storeSum, type Picks, type QuoteState, type StoreSum } from './compare';
import { joinAnd, low } from './text';
import type { StoreId } from './store/types';
import type { GroceryItem, GroceryList } from './types';

export type Mode = 'before' | 'after';

export interface Removed {
  id: string;
  name: string;
}

export interface Spare {
  id: string;
  name: string;
  /** Whole packs no longer needed. */
  packs: number;
  /** Fresh vegetables, herbs, dairy, paneer, bread: won't keep to next week. */
  spoils: boolean;
}

export interface Comparison {
  mode: Mode;
  /** What the screens show: before ordering the full need; after, covered items are `have` and the rest are what's left to buy. */
  list: GroceryList;
  /** Items with something still to buy (ticked or not: ticks are the screen's business). */
  toBuy: GroceryItem[];
  /** What changes added. Before: more packs than the baseline (or new). After: the same as toBuy. */
  added: GroceryItem[];
  /** Before ordering: on the baseline, needed by nothing now. */
  removed: Removed[];
  /** After ordering: bought for the plan, no longer needed. */
  spare: Spare[];
}

export interface Covered {
  status: Order['status'];
  /** Confirmed packs. */
  bought: Readonly<Record<string, number>>;
  /** Sent to an app, unanswered, and what the household had when it sent the main order: covered for now, never spare. */
  sent: Readonly<Record<string, number>>;
}

const plus = (a: Readonly<Record<string, number>>, b: Readonly<Record<string, number>> | undefined): Record<string, number> => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b ?? {})) out[k] = (out[k] ?? 0) + v;
  return out;
};

export const coveredOf = (o: Order): Covered => ({
  status: o.status,
  bought: o.bought,
  sent: plus(plus(o.home ?? {}, o.status === 'sent' ? o.sent?.items : undefined), o.status === 'sent' ? o.sent?.home : undefined),
});

const nameOf = (id: string): string => {
  const i = CATALOGUE.ingredients.get(id);
  return i ? displayOf(i).name : id;
};

/** The dish ids each meal cooks: `${day}:${slot}` → ids. Skipped meals have none; add-ons are included. */
export function mealDishes(plan: PlanState, addons: readonly { day: number; slot: string; dish_id: string }[] = []): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  plan.week.days.forEach((d, i) => {
    for (const [slot, m] of Object.entries(d.meals)) {
      if (!m || plan.skipped[`${i}:${slot}` as `${number}:breakfast`]) continue;
      out[`${i}:${slot}`] = m.shape === 'thali' ? [m.dal_id, m.sabzi_id] : m.shape === 'leftovers' ? [] : [m.dish_id];
    }
  });
  for (const a of addons) {
    const k = `${a.day}:${a.slot}`;
    if (out[k]) out[k] = [...out[k]!, a.dish_id];
  }
  return out;
}

/** The baseline for a plan: its list's packs, and the dishes of each meal. */
export function baselineOf(need: GroceryList, plan: PlanState, addons: readonly { day: number; slot: string; dish_id: string }[] = []): Baseline {
  const packs: Record<string, number> = {};
  for (const i of [...need.items, ...need.basics]) packs[i.id] = i.packs;
  return { packs, dishes: mealDishes(plan, addons) };
}

const dayNames = (n: number) => Array.from({ length: n }, (_, i) => WEEKDAYS_EN[i % 7]!);

/** "gajar matar on Monday": only the uses a change added (dishes not in that meal at the baseline). */
function forText(item: GroceryItem, baseline: Baseline | null, days: number): string {
  const uses = item.useList ?? [];
  const fresh = baseline ? uses.filter((u: Use) => u.kind === 'dish' && u.slots.some((s) => !(baseline.dishes[`${u.day}:${s}`] ?? []).includes(u.id))) : uses;
  return fresh.length ? usesText(fresh, dayNames(days), CATALOGUE) : item.uses;
}

/** The comparison. `need` is buildGroceryList's full list for the plan. */
export function compareNeeds(args: { need: GroceryList; covered: Covered; baseline: Baseline | null; days?: number }): Comparison {
  const { need, covered, baseline } = args;
  const days = args.days ?? 7;
  const mode: Mode = covered.status === 'none' ? 'before' : 'after';

  if (mode === 'before') {
    const added: GroceryItem[] = [];
    const items = need.items.map((i) => {
      const was = baseline?.packs[i.id];
      if (!baseline || (was !== undefined && i.packs <= was)) return i;
      const a: GroceryItem = { ...i, added: was === undefined, forText: forText(i, baseline, days) };
      added.push(a);
      return a;
    });
    const now = new Set([...need.items, ...need.basics].map((i) => i.id));
    const removed = baseline
      ? Object.keys(baseline.packs).filter((id) => !now.has(id) && !isBasic(id)).map((id) => ({ id, name: nameOf(id) }))
      : [];
    return { mode, list: { ...need, items }, toBuy: items, added, removed, spare: [] };
  }

  const coveredPacks = (id: string) => (covered.bought[id] ?? 0) + (covered.sent[id] ?? 0);
  const reduce = (i: GroceryItem): GroceryItem => {
    const c = coveredPacks(i.id) * i.pack_size;
    if (c <= 0) return { ...i, added: true, forText: forText(i, baseline, days) };
    if (i.need - c <= 1e-9) return { ...i, have: true };
    const left = i.need - c;
    const packs = Math.max(1, Math.ceil(left / i.pack_size - 1e-9));
    return { ...i, need: left, packs, pack_label: relabel(i, packs), pack_label_hi: relabelHi(i, packs), added: true, forText: forText(i, baseline, days) };
  };
  const items = need.items.map(reduce);
  const basics = need.basics.map((b) => (coveredPacks(b.id) * b.pack_size >= b.need - 1e-9 && coveredPacks(b.id) > 0 ? { ...b, have: true } : b));
  const toBuy = items.filter((i) => !i.have);

  const needPacks = new Map([...need.items, ...need.basics].map((i) => [i.id, i.packs]));
  const spare: Spare[] = [];
  for (const [id, b] of Object.entries(covered.bought)) {
    if (isBasic(id)) continue;
    const planned = baseline ? baseline.packs[id] ?? 0 : b;
    const s = Math.min(b, planned) - (needPacks.get(id) ?? 0);
    if (s > 0) spare.push({ id, name: nameOf(id), packs: s, spoils: spoils(id) });
  }
  return { mode, list: { ...need, items, basics }, toBuy, added: toBuy, removed: [], spare };
}

// Pack labels for a reduced amount: "1 kg" when 2 of 3 kg are bought. Same rules as the list's own.
function relabel(i: GroceryItem, packs: number): string {
  const ing = CATALOGUE.ingredients.get(i.id);
  return ing ? packLabels(displayOf(ing).style, packs, i.pack_size, ing.base_unit).en : i.pack_label;
}
function relabelHi(i: GroceryItem, packs: number): string {
  const ing = CATALOGUE.ingredients.get(i.id);
  return ing ? packLabels(displayOf(ing).style, packs, i.pack_size, ing.base_unit).hi : i.pack_label_hi;
}

// ─── Words for the screens ────────────────────────────────────────────────────────────────────

const shortName = (name: string) => low(name.replace(/\s*\(.*\)\s*/, ''));

/** "carrots and more potatoes": new items by name, more of an existing one as "more …". */
export function addedText(added: readonly GroceryItem[]): string {
  return joinAnd(added.map((i) => (i.added ? shortName(i.name) : `more ${shortName(i.name)}`)));
}

export const namesText = (xs: readonly { name: string }[]): string => joinAnd(xs.map((x) => shortName(x.name)));

/** Estimated cost of items at their seed pack price, paise. An ESTIMATE. */
export const seedCost = (items: readonly GroceryItem[]): number => items.reduce((n, i) => n + (i.seed_pack_paise ?? 0) * i.packs, 0);

/** The cheapest app for these items (fewest missing, then lowest total with fees), or null until every app has answered. */
export function bestOffer(quotes: ReadonlyMap<StoreId, QuoteState>, cart: readonly GroceryItem[], picks: Picks, order: readonly StoreId[]): { store: StoreId; sum: StoreSum } | null {
  if (!cart.length || order.some((id) => (quotes.get(id)?.status ?? 'loading') === 'loading')) return null;
  const sums = new Map<StoreId, StoreSum>();
  for (const id of order) {
    const q = quotes.get(id);
    if (q?.status === 'ok') sums.set(id, storeSum(q.quote, cart, picks));
  }
  const best = cheapest(sums, order);
  return best ? { store: best, sum: sums.get(best)! } : null;
}

/** Ticked items still to buy. */
export const cartOf = (c: Comparison, picks: Picks): GroceryItem[] => c.toBuy.filter((i) => isOn(picks, i));

/** Dishes the change brought in that these items are for (uses not in that meal at the baseline), in week order. */
export function changedDishIds(items: readonly GroceryItem[], baseline: Baseline | null): string[] {
  const out: string[] = [];
  for (const i of items) {
    for (const u of i.useList ?? []) {
      if (u.kind !== 'dish' || out.includes(u.id)) continue;
      if (!baseline || u.slots.some((s) => !(baseline.dishes[`${u.day}:${s}`] ?? []).includes(u.id))) out.push(u.id);
    }
  }
  return out;
}

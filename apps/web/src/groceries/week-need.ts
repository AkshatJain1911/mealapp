/**
 * The week's full grocery need and its comparison, from the shared document. Week, Groceries and Home
 * all call these, so they always agree on what's to buy, how much and for which meal.
 */
import type { MealSlot } from '@mealapp/core';
import { planSource } from '@/plan/source';
import type { PlanState, SwapSlot } from '@/plan/types';
import { recipeForList } from '@/recipes/use';
import type { Addon, AppDoc, WeekDoc } from '@/store/doc';
import { buildGroceryList, type ListAddon } from './build-list';
import { baselineOf, compareNeeds, coveredOf, seedCost, type Comparison } from './needs';
import type { GroceryItem, GroceryList } from './types';

type Recipes = AppDoc['recipes'];
const { household } = planSource.getWeekPlan();

/** Add-ons to buy for: a note (a plate made differently) buys nothing. */
export const listAddons = (addons: readonly Addon[]): ListAddon[] =>
  addons.filter((a) => a.note === undefined).map((a) => {
    const [d, s] = a.key.split(':');
    return { day: Number(d), slot: s as MealSlot, dish_id: a.dish_id };
  });

// One-entry cache: every screen asks for the same week, and the list takes a few milliseconds.
let last: { plan: PlanState; recipes: Recipes; addons: readonly Addon[]; list: GroceryList } | null = null;

/** Everything the plan needs this week, before anything bought is taken off. */
export function needFor(plan: PlanState, recipes: Recipes, addons: readonly Addon[]): GroceryList {
  if (last && last.plan === plan && last.recipes === recipes && last.addons === addons) return last.list;
  const list = buildGroceryList(plan, household, undefined, { recipeFor: recipeForList(recipes), addons: listAddons(addons) });
  last = { plan, recipes, addons, list };
  return list;
}

/** The comparison for this week as the document stands. Null without a plan. */
export function comparisonOf(doc: AppDoc): Comparison | null {
  const w = doc.week;
  if (!w.plan) return null;
  return compareNeeds({ need: needFor(w.plan, doc.recipes, w.addons), covered: coveredOf(w.order), baseline: w.baseline, days: w.plan.week.days.length });
}

/** The baseline as of now: the list the plan needs as it stands. */
export function baselineNow(doc: AppDoc): WeekDoc['baseline'] {
  const w = doc.week;
  return w.plan ? baselineOf(needFor(w.plan, doc.recipes, w.addons), w.plan, listAddons(w.addons)) : null;
}

/**
 * Keep the baseline in step: a week with a plan always has one (set the first time it is seen, so
 * a saved week from before v3 starts comparing from how it is now), and a week without has none.
 */
export function withBaseline(doc: AppDoc): AppDoc {
  const w = doc.week;
  if (w.plan && !w.baseline) return { ...doc, week: { ...w, baseline: baselineNow(doc) } };
  if (!w.plan && w.baseline) return { ...doc, week: { ...w, baseline: null } };
  return doc;
}

export interface AltNeed {
  /** Items this dish would add to what's left to buy (new, or more packs). */
  items: GroceryItem[];
  /** Their estimated cost (seed prices), paise. An ESTIMATE, like every swap-sheet price. */
  cost_paise: number;
}

/**
 * After buying: what each alternative would add to the shopping, against what's left to buy now.
 * Uses the same comparison, so "you have everything" in the swap sheet means exactly that.
 */
export function altNeeds(doc: AppDoc, plan: PlanState, day: number, slot: SwapSlot, dishIds: readonly string[]): Map<string, AltNeed> {
  const w = doc.week;
  const covered = coveredOf(w.order);
  const now = compareNeeds({ need: needFor(plan, doc.recipes, w.addons), covered, baseline: w.baseline });
  const left = new Map(now.toBuy.map((i) => [i.id, i.packs]));
  const out = new Map<string, AltNeed>();
  for (const id of dishIds) {
    const p = planSource.applySwap(plan, day, slot, id).state;
    const list = buildGroceryList(p, household, undefined, { recipeFor: recipeForList(doc.recipes), addons: listAddons(w.addons) });
    const after = compareNeeds({ need: list, covered, baseline: w.baseline });
    const items = after.toBuy
      .filter((i) => i.packs > (left.get(i.id) ?? 0))
      .map((i) => ({ ...i, packs: i.packs - (left.get(i.id) ?? 0) }));
    out.set(id, { items, cost_paise: seedCost(items) });
  }
  return out;
}

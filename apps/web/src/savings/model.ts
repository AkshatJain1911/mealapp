/**
 * Money saved: dinners cooked at home instead of ordered in, and orders placed on the cheapest app.
 * Pure. The user is never asked what they spend outside.
 *
 * - A dinner's saving = the usual price of ordering dinner in for this household (config.ts,
 *   PLACEHOLDER) minus what the dinner's groceries cost (seed prices, an estimate), never below 0.
 * - A dinner counts once, when cooking mode is finished or "How was the …?" is answered (or the
 *   user says they had it). Its amount is frozen then. Undo removes it with the change it came
 *   with; eating out removes it.
 * - An order's app saving is the "You save ₹X" /groceries showed, counted once the user confirms
 *   the order went through (home/order.ts).
 * - Entries are kept across weeks, so the total and the history survive a new week.
 */
import type { MealSlot } from '@mealapp/core';
import { buildGroceryList } from '@/groceries/build-list';
import { listAddons } from '@/groceries/week-need';
import { planSource } from '@/plan/source';
import type { PlanState } from '@/plan/types';
import { recipeForList } from '@/recipes/use';
import type { Addon, AppDoc, SavingEntry } from '@/store/doc';
import { CITY_TYPE, ORDERING_PRICE, type CityType } from './config';

const { household } = planSource.getWeekPlan();

export function orderingPrice(people: number, city: CityType = CITY_TYPE): number {
  const t = ORDERING_PRICE[city];
  const n = Math.max(1, Math.round(people));
  return n <= 4 ? t.by_size[n - 1]! : t.by_size[3] + (n - 4) * t.per_extra;
}

const SLOTS: readonly MealSlot[] = ['breakfast', 'lunch', 'snack', 'dinner'];

/**
 * What one dinner's groceries cost for the household, paise: the week's list for that one sitting,
 * at seed prices per unit (not whole packs). An ESTIMATE, like every seed price.
 */
export function dinnerCost(plan: PlanState, day: number, recipes: AppDoc['recipes'], addons: readonly Addon[] = []): number {
  const skipped = { ...plan.skipped };
  plan.week.days.forEach((_, d) => {
    for (const s of SLOTS) if (!(d === day && s === 'dinner')) skipped[`${d}:${s}`] = true;
  });
  const only: PlanState = { ...plan, skipped };
  const list = buildGroceryList(only, household, undefined, {
    recipeFor: recipeForList(recipes),
    addons: listAddons(addons).filter((a) => a.day === day && a.slot === 'dinner'),
  });
  let paise = 0;
  for (const i of [...list.items, ...list.basics]) if (i.seed_pack_paise !== null && i.pack_size > 0) paise += (i.need / i.pack_size) * i.seed_pack_paise;
  return Math.round(paise);
}

/** Saving for tonight's dinner, rounded to whole rupees: ordering price minus grocery cost, never below 0. */
export function dinnerSaving(plan: PlanState, day: number, recipes: AppDoc['recipes'], addons: readonly Addon[] = [], people = household.members.length): number {
  const raw = orderingPrice(people) - dinnerCost(plan, day, recipes, addons);
  return Math.max(0, Math.round(raw / 100) * 100);
}

export const dinnerKey = (weekOf: string, day: number): string => `${weekOf}|${day}:dinner`;

/** Count tonight's dinner once. A second call (cooking mode, then a rating) changes nothing. */
export function earnDinner(doc: AppDoc, day: number, dishId: string, paise: number, at: string): AppDoc {
  const key = dinnerKey(doc.week.week_of, day);
  if (paise <= 0 || doc.savings.some((e) => e.key === key)) return doc;
  return { ...doc, savings: [...doc.savings, { week_of: doc.week.week_of, kind: 'dinner', key, dish_id: dishId, paise, at }] };
}

/** Eating out: the dinner isn't counted. */
export function unearnDinner(doc: AppDoc, day: number): AppDoc {
  const key = dinnerKey(doc.week.week_of, day);
  return doc.savings.some((e) => e.key === key) ? { ...doc, savings: doc.savings.filter((e) => e.key !== key) } : doc;
}

export const earnedTonight = (doc: AppDoc, day: number): SavingEntry | null => doc.savings.find((e) => e.key === dinnerKey(doc.week.week_of, day)) ?? null;

const sum = (es: readonly SavingEntry[]) => es.reduce((n, e) => n + e.paise, 0);

export interface SavingsSummary {
  total: number;
  week: number;
  /** Nothing saved yet, ever. */
  none: boolean;
  /** "October": the month of the first saving (or this month). */
  since: string;
  /** The last four weeks that have started since the first saving, oldest first; this week last. */
  weeks: { week_of: string; paise: number; current: boolean }[];
  dinners: { count: number; paise: number };
  app: { paise: number; entries: SavingEntry[] };
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export function summary(doc: AppDoc): SavingsSummary {
  const weekOf = doc.week.week_of;
  const es = doc.savings;
  const mine = es.filter((e) => e.week_of === weekOf);
  const first = es.reduce<string | null>((m, e) => (m === null || e.week_of < m ? e.week_of : m), null) ?? weekOf;
  const firstAt = es.reduce<string | null>((m, e) => (m === null || e.at < m ? e.at : m), null);
  const month = Number((firstAt ?? `${weekOf}T00:00:00Z`).slice(5, 7)) - 1;
  const weeks: SavingsSummary['weeks'] = [];
  for (let k = 3; k >= 0; k--) {
    const w = addDays(weekOf, -7 * k);
    if (w < first) continue;
    weeks.push({ week_of: w, paise: sum(es.filter((e) => e.week_of === w)), current: k === 0 });
  }
  const dinners = mine.filter((e) => e.kind === 'dinner');
  const apps = mine.filter((e) => e.kind === 'app');
  return {
    total: sum(es), week: sum(mine), none: es.length === 0, since: MONTHS[month] ?? '',
    weeks, dinners: { count: dinners.length, paise: sum(dinners) }, app: { paise: sum(apps), entries: apps },
  };
}

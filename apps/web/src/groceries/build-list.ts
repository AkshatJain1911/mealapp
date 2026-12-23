/**
 * The week's plan → the grocery list. Pure: no React, no storage, no prices from a store.
 *
 * Quantities are core's (packages/core/quantities.ts `cookingFor`), so the list orders what the plan
 * screen shows, to measured portions: recipes re-based to the portion table, batch floors applied,
 * staples linear and oil and masala sub-linear, a base and the lunch sides per sitting. A lunch sabzi
 * carried forward to dinner is one batch for both sittings: one purchase. Skipped meals and the
 * leftovers night buy nothing. The same ingredient across dishes is added up, then rounded up to
 * whole packs.
 */
import { buildCatalogue, cookingFor, seasonOf, type Catalogue, type Day, type Household, type MealSlot, type PortionSize } from '@mealapp/core';
import { accompaniments, bases, dishes, ingredients, priceSeeds, type Dish, type DishIngredient, type Ingredient } from '@mealapp/data';
import { NUMBER_WORDS, gt } from '@/i18n/groceries';
import { MONTHS_SHORT, WEEKDAYS_EN } from '@/i18n/plan';
import { planSource } from '@/plan/source';
import type { PlanState } from '@/plan/types';
import { CATALOG_ORDER, GROUPS, amount, basicRank, displayOf, packLabels, tintOf } from './catalog';
import { PLACEHOLDER_DISHES, PLACEHOLDER_INGREDIENTS, PLACEHOLDER_PRICES } from './placeholder-data';
import { joinAnd, low } from './text';
import { WANT_INGREDIENTS, WANT_PRICES, WANT_RECIPES } from '@/wants/placeholder';
import type { GroceryItem, GroceryList } from './types';

/** The dataset plus the placeholder recipes, as core wants it. */
export const CATALOGUE: Catalogue = buildCatalogue(
  [...dishes, ...PLACEHOLDER_DISHES, ...WANT_RECIPES],
  bases,
  [...ingredients, ...PLACEHOLDER_INGREDIENTS, ...WANT_INGREDIENTS],
  [...priceSeeds, ...PLACEHOLDER_PRICES, ...WANT_PRICES],
  accompaniments,
);

const PLACEHOLDER_DISH_IDS = new Set([...PLACEHOLDER_DISHES, ...WANT_RECIPES].map((d) => d.id));
const PLACEHOLDER_ING_IDS = new Set([...PLACEHOLDER_INGREDIENTS, ...WANT_INGREDIENTS].map((i) => i.id));

/** Only `members` matters for quantities; the rest is what core's Household type requires. */
function householdOf(members: readonly PortionSize[]): Household {
  return {
    id: 'web', wa_number: '', members: [...members], slots: ['breakfast', 'lunch', 'snack', 'dinner'],
    budget_per_person_weekly_paise: 0, cuisines: [], diet: 'veg',
  };
}

// ─── "For …": the dishes and days that need an item ─────────────────────────────────────────────

type UseKind = 'dish' | 'base' | 'side';
/** One reason an item is on the list: a dish (or base, or side) on a day, at these meals. */
export interface Use { kind: UseKind; id: string; day: number; slots: MealSlot[]; /** A "just me" portion. */ mine?: true }

const BASE_NAMES: Readonly<Record<string, string>> = { phulka: 'phulka', 'plain-rice': 'rice', 'makki-roti': 'makki di roti', puri: 'puri' };
const SIDE_NAMES: Readonly<Record<string, string>> = {
  dahi: 'dahi with lunch', salad: 'salad with lunch', papad: 'papad', sambar: 'sambar', 'coconut-chutney': 'chutney', 'green-chutney': 'hari chutney',
};


function nameOfUse(u: Use, cat: Catalogue): string {
  if (u.kind === 'base') return BASE_NAMES[u.id] ?? low(cat.bases.get(u.id)?.name ?? u.id);
  if (u.kind === 'side') return SIDE_NAMES[u.id] ?? u.id;
  const name = low(planSource.dish(u.id)?.name ?? cat.dishes.get(u.id)?.name ?? u.id);
  return u.mine ? gt('uses.for_you', { name }) : name;
}

/**
 * "aloo methi, Monday lunch and dinner", "dal tadka on Monday", "phulka on five days", or
 * "almost every meal" when it is in most of the week. Dishes first, in the order the week eats them.
 */
export function usesText(uses: readonly Use[], dayNames: readonly string[], cat: Catalogue): string {
  const groups = new Map<string, { name: string; kind: UseKind; first: number; days: Map<number, Set<MealSlot>> }>();
  for (const u of uses) {
    const key = `${u.kind}:${u.id}${u.mine ? ':mine' : ''}`;
    const g = groups.get(key) ?? { name: nameOfUse(u, cat), kind: u.kind, first: u.day, days: new Map() };
    const slots = g.days.get(u.day) ?? new Set<MealSlot>();
    u.slots.forEach((s) => slots.add(s));
    g.days.set(u.day, slots);
    g.first = Math.min(g.first, u.day);
    groups.set(key, g);
  }
  const rank: Record<UseKind, number> = { dish: 0, base: 1, side: 2 };
  const list = [...groups.values()].sort((a, b) => rank[a.kind] - rank[b.kind] || a.first - b.first);
  const dishCount = list.filter((g) => g.kind === 'dish').length;
  if (dishCount >= 7) return gt('uses.every_meal');
  // Dishes eaten at the same time share it: "besan chilla and kadhi pakora on Friday".
  type When = { key: string; phrase: (names: string) => string };
  const whens = new Map<string, { when: When; names: string[] }>();
  for (const g of list) {
    const days = [...g.days.keys()].sort((a, b) => a - b);
    const [a, b] = [dayNames[days[0]!]!, dayNames[days[1] ?? 0]!];
    let when: When;
    if (days.length === 1) {
      const slots = g.days.get(days[0]!)!;
      when = slots.has('lunch') && slots.has('dinner')
        ? { key: `ld:${a}`, phrase: (names) => gt('uses.lunch_dinner', { names, day: a }) }
        : { key: `on:${a}`, phrase: (names) => gt('uses.on_day', { names, day: a }) };
    } else if (days.length === 2) when = { key: `two:${a}:${b}`, phrase: (names) => gt('uses.on_two', { names, a, b }) };
    else if (days.length >= 7) when = { key: 'every', phrase: (names) => gt('uses.every_day', { names }) };
    else when = { key: `n:${days.length}`, phrase: (names) => gt('uses.on_n', { names, n: NUMBER_WORDS[days.length]! }) };
    const w = whens.get(when.key) ?? { when, names: [] };
    w.names.push(g.name);
    whens.set(when.key, w);
  }
  const phrases = [...whens.values()].map((w) => w.when.phrase(joinAnd(w.names)));
  if (phrases.length > 4) return joinAnd([...phrases.slice(0, 3), gt('uses.more', { n: phrases.length - 3 })]);
  return joinAnd(phrases);
}

// ─── Notes ─────────────────────────────────────────────────────────────────────────────────────

/** Left over after this week, from the pack size. Only for things that keep (monthly staples). */
export function leftoverNote(need: number, packs: number, packSize: number, i: Ingredient): string {
  if (i.cadence !== 'monthly') return '';
  const left = packs * packSize - need;
  if (left <= 0) return '';
  if (left >= need) return gt('note.enough');
  const step = i.base_unit === 'piece' ? 1 : left >= 1000 ? 500 : 100;
  const rounded = Math.round(left / step) * step;
  if (rounded <= 0 || left < packSize * 0.1) return '';
  return gt('note.left', { amount: amount(rounded, i.base_unit) });
}

function noteFor(need: number, packs: number, packSize: number, i: Ingredient, weekOf: string, keeps: boolean): string {
  const parts: string[] = [];
  const left = leftoverNote(need, packs, packSize, i);
  if (left) parts.push(left);
  else if (i.seasons?.includes(seasonOf(weekOf))) parts.push(gt('note.season'));
  else if (keeps) parts.push(gt('note.keeps'));
  // CLAUDE.md: volatile produce must be caveated, never stated flatly.
  if (i.volatile) parts.push(gt('note.volatile'));
  return parts.join(' ');
}

// ─── The list ──────────────────────────────────────────────────────────────────────────────────

const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);
const weekday = (iso: string) => WEEKDAYS_EN[(utc(iso).getUTCDay() + 6) % 7]!;
const short = (iso: string) => `${utc(iso).getUTCDate()} ${MONTHS_SHORT[utc(iso).getUTCMonth()]}`;

/** Within a group: the catalogue's order (the design's, where it has one), then the dataset's. */
const DATASET_ORDER = new Map([...ingredients, ...PLACEHOLDER_INGREDIENTS].map((x, k) => [x.id, k]));
const GROUP_RANK = new Map<string, number>(GROUPS.map((g, k) => [g.id, k]));
const rankOf = (id: string) => CATALOG_ORDER.get(id) ?? 1000 + (DATASET_ORDER.get(id) ?? 0);

/** "Just me": one portion of a dish added to a meal, on top of the household's food. */
export interface ListAddon { day: number; slot: MealSlot; dish_id: string }

export interface ListOptions {
  /** Overrides a dish's ingredients for the household (their own recipe, scaled), per adult serving. */
  recipeFor?: (dishId: string) => DishIngredient[] | null;
  /**
   * One-person add-ons. Each is one adult portion of the dish's recipe as purchased, with no batch
   * floor (a floor would buy four plates for one) and no base (it shares the family's).
   */
  addons?: readonly ListAddon[];
}

/**
 * The plan's full need, before anything bought is taken off. What is bought or sent is compared
 * with it in needs.ts (compareNeeds), the one place every screen gets "to buy" and "spare" from.
 */

export function buildGroceryList(plan: PlanState, household: { members: readonly PortionSize[] }, cat: Catalogue = CATALOGUE, opts: ListOptions = {}): GroceryList {
  if (opts.recipeFor) cat = withRecipes(cat, plan, opts.recipeFor, (opts.addons ?? []).map((a) => a.dish_id));
  const h = householdOf(household.members);
  const days = plan.week.days;
  const dayNames = days.map((d) => weekday(d.date));
  const totals = new Map<string, { qty: number; uses: Use[]; meals: Set<string> }>();
  const usedPlaceholders = new Set<string>();

  const add = (id: string, qty: number, use: Use) => {
    const t = totals.get(id) ?? { qty: 0, uses: [], meals: new Set<string>() };
    t.qty += qty;
    t.uses.push(use);
    use.slots.forEach((s) => t.meals.add(`${use.day}:${s}`));
    totals.set(id, t);
  };

  days.forEach((d, i) => {
    // Meals the user isn't cooking are dropped before core sees the day; unknown dishes are skipped.
    const meals: Day['meals'] = {};
    for (const [slot, meal] of Object.entries(d.meals) as [MealSlot, NonNullable<Day['meals'][MealSlot]>][]) {
      if (plan.skipped[`${i}:${slot}`]) continue;
      const ids = meal.shape === 'thali' ? [meal.dal_id, meal.sabzi_id] : meal.shape === 'leftovers' ? [] : [meal.dish_id];
      if (!ids.every((id) => cat.dishes.has(id))) continue;
      ids.filter((id) => PLACEHOLDER_DISH_IDS.has(id)).forEach((id) => usedPlaceholders.add(id));
      meals[slot] = meal;
    }
    const cooking = cookingFor({ ...d, meals }, h, cat);
    for (const b of cooking.batches) for (const [id, q] of b.quantities) add(id, q, { kind: 'dish', id: b.dish_id, day: i, slots: b.slots });
    for (const b of cooking.bases) for (const [id, q] of b.quantities) add(id, q, { kind: 'base', id: b.base_id, day: i, slots: [b.slot] });
    for (const a of cooking.accompaniments) for (const [id, q] of a.quantities) add(id, q, { kind: 'side', id: a.id, day: i, slots: [a.slot] });
  });

  for (const a of opts.addons ?? []) {
    if (plan.skipped[`${a.day}:${a.slot}`]) continue;
    const dish = cat.dishes.get(a.dish_id);
    if (!dish) continue;
    if (PLACEHOLDER_DISH_IDS.has(a.dish_id)) usedPlaceholders.add(a.dish_id);
    for (const x of dish.ingredients) {
      const ing = cat.ingredients.get(x.ingredient_id);
      if (ing && x.qty_per_serving > 0) add(x.ingredient_id, x.qty_per_serving, { kind: 'dish', id: a.dish_id, day: a.day, slots: [a.slot], mine: true });
    }
  }

  const items: GroceryItem[] = [];
  const basics: GroceryItem[] = [];
  const usedPlaceholderIngredients: string[] = [];
  for (const [id, { qty, uses, meals }] of totals) {
    const ing = cat.ingredients.get(id);
    const price = cat.prices.get(id);
    if (!ing || qty <= 0) continue;
    const packSize = price?.pack_size ?? ing.typical_pack_size;
    const packs = Math.max(1, Math.ceil(qty / packSize - 1e-9)); // float dust must not buy an extra pack
    const d = displayOf(ing);
    const labels = packLabels(d.style, packs, packSize, ing.base_unit);
    if (PLACEHOLDER_ING_IDS.has(id)) usedPlaceholderIngredients.push(id);
    const item: GroceryItem = {
      id, name: d.name, name_hi: d.name_hi, section: d.section, icon: d.icon, tint: tintOf(d.section), unit: ing.base_unit,
      need: qty, pack_size: packSize, packs, pack_label: labels.en, pack_label_hi: labels.hi,
      uses: usesText(uses, dayNames, cat),
      note: noteFor(qty, packs, packSize, ing, plan.week.week_of, d.keeps),
      seed_pack_paise: price?.pack_price_paise ?? null,
      placeholder: PLACEHOLDER_ING_IDS.has(id),
      meals: [...meals],
      useList: uses,
    };
    (d.section === 'basic' ? basics : items).push(item);
  }

  items.sort((a, b) => (GROUP_RANK.get(a.section) ?? 99) - (GROUP_RANK.get(b.section) ?? 99) || rankOf(a.id) - rankOf(b.id));
  basics.sort((a, b) => basicRank(a.id) - basicRank(b.id) || a.name.localeCompare(b.name));

  return {
    week_of: plan.week.week_of,
    label: `${short(days[0]!.date)} to ${short(days[days.length - 1]!.date)}`,
    items,
    basics,
    placeholders: { dishes: [...usedPlaceholders].sort(), ingredients: usedPlaceholderIngredients.sort() },
  };
}

/** The catalogue with some dishes' ingredients replaced (the household's own recipes). */
function withRecipes(cat: Catalogue, plan: PlanState, recipeFor: NonNullable<ListOptions['recipeFor']>, extra: readonly string[] = []): Catalogue {
  const ids = new Set<string>(extra);
  for (const d of plan.week.days) for (const m of Object.values(d.meals)) {
    if (!m) continue;
    if (m.shape === 'thali') ids.add(m.dal_id).add(m.sabzi_id);
    else if (m.shape !== 'leftovers') ids.add(m.dish_id);
  }
  let changed: Map<string, Dish> | null = null;
  for (const id of ids) {
    const own = recipeFor(id);
    const base = cat.dishes.get(id);
    if (!own || !base) continue;
    changed ??= new Map(cat.dishes);
    changed.set(id, { ...base, ingredients: own });
  }
  return changed ? { ...cat, dishes: changed } : cat;
}

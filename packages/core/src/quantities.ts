import type { Accompaniment, Base, Dish, DishIngredient, FoodGroup, Ingredient, ScalingClass, VegDensity } from '@mealapp/data';
import type { Catalogue, Day, Household, Meal, MealSlot, PortionSize, Week } from './types';
import { SLOT_ORDER, mealBaseId, mealDishIds } from './types';
import { cookMinutes } from './validate';

// ─── Portion model (research: ICMR-NIN / NNMB / HCES; measured intake, never guidelines) ─────────

/** Medium = adult woman (measured intake 13–15% below men). Small = child (roti 1.5–2 vs 3). */
export const PORTION_MULTIPLIER: Record<PortionSize, number> = { large: 1, medium: 0.85, small: 0.6 };

/** Per large adult, per sitting, edible raw weight (eggs in pieces). */
export const PORTION = {
  pulse_g: 22,
  paneer_g: 40,
  egg_pieces: 1,                // 55 g
  meat_g: 100,
  mutton_g: 80,
  fish_g: 100,
  veg_g: { leafy: 150, gourd: 200, root: 100, regular: 115 } satisfies Record<VegDensity, number>,
} as const;

/**
 * Measured pulse intake per adult per day, all forms (dal, besan, chana, sprouts): HCES 2023-24 25 g,
 * NNMB 45 g. This is the quantity the research measured; "dal sittings a week" is only a proxy for it.
 */
export const PULSE_MEASURED_G_PER_DAY = { hces: 25, nnmb: 45 } as const;

/** Hard minimum batch, whatever the household size. Dry dal; as-bought primary vegetable. */
export const BATCH_FLOOR = { pulse_g: 90, vegetable_g: 250 } as const;

/** Exponent on portions n for each scaling class. ×1.3 per doubling = n^log2(1.3); ×1.5 = n^log2(1.5). */
export const SCALING_EXPONENT: Record<ScalingClass, number> = {
  linear: 1,
  oil: 0.8,
  whole_spice: Math.log2(1.3),
  ground_spice: Math.log2(1.5),
};

/** Monthly staples are amortised: weeks per month. */
export const WEEKS_PER_MONTH = 365.25 / 12 / 7;

/** Which food group sets a dish's portion, highest priority first. */
const PRIMARY_PRIORITY: readonly FoodGroup[] = ['meat', 'fish', 'paneer', 'egg', 'pulse', 'vegetable'];

export const eaterUnits = (members: readonly PortionSize[]): number =>
  members.reduce((s, m) => s + PORTION_MULTIPLIER[m], 0);

export const scaleFor = (cls: ScalingClass, n: number): number => n ** SCALING_EXPONENT[cls];

function ing(cat: Catalogue, id: string): Ingredient {
  const i = cat.ingredients.get(id);
  if (!i) throw new Error(`Unknown ingredient '${id}'`);
  return i;
}

/** Less dal than this per serving is tempering (the chana dal in a poriyal), not what the dish is made of. */
const PRIMARY_PULSE_MIN_G = 5;

export function primaryGroup(dish: Dish, cat: Catalogue): FoodGroup | null {
  const main = dish.ingredients.filter((x) => ing(cat, x.ingredient_id).food_group !== 'pulse' || x.qty_per_serving >= PRIMARY_PULSE_MIN_G);
  const groups = new Set(main.map((x) => ing(cat, x.ingredient_id).food_group));
  return PRIMARY_PRIORITY.find((g) => groups.has(g)) ?? null;
}

/** Edible portion for one large adult of a primary ingredient. */
function edibleTarget(i: Ingredient): number {
  switch (i.food_group) {
    case 'pulse': return PORTION.pulse_g;
    case 'paneer': return PORTION.paneer_g;
    case 'egg': return PORTION.egg_pieces;
    case 'meat': return i.id === 'mutton' ? PORTION.mutton_g : PORTION.meat_g;
    case 'fish': return PORTION.fish_g;
    case 'vegetable': return PORTION.veg_g[i.veg_density ?? 'regular'];
    default: throw new Error(`'${i.id}' is not a primary ingredient`);
  }
}

/**
 * Factor that re-bases a pre-research recipe so its primary ingredient lands on the measured
 * portion (as-bought, via yield). Mixed primaries (aloo + gobi) split the target by recipe share.
 * Never scales a recipe UP (factor ≤ 1): thin dishes like rasam use little dal by design.
 * Standalones are not re-based: the portion table has no row for poha, dosa or biryani.
 */
export function rebaseFactor(dish: Dish, cat: Catalogue): number {
  if (dish.texture === 'standalone') return 1;
  const group = primaryGroup(dish, cat);
  if (!group) return 1;
  const primaries = dish.ingredients.filter((x) => ing(cat, x.ingredient_id).food_group === group);
  const recipeTotal = primaries.reduce((s, x) => s + x.qty_per_serving, 0);
  const targetAsBought = primaries.reduce((s, x) => {
    const i = ing(cat, x.ingredient_id);
    return s + (x.qty_per_serving / recipeTotal) * (edibleTarget(i) / i.yield_factor);
  }, 0);
  return Math.min(1, targetAsBought / recipeTotal);
}

/** Per-large-adult, per-sitting quantities after re-basing. */
export function perUnitRecipe(dish: Dish, cat: Catalogue): DishIngredient[] {
  const k = rebaseFactor(dish, cat);
  return dish.ingredients.map((x) => ({ ingredient_id: x.ingredient_id, qty_per_serving: x.qty_per_serving * k }));
}

export type Quantities = Map<string, number>;

function addInto(into: Quantities, from: Quantities): void {
  for (const [id, q] of from) into.set(id, (into.get(id) ?? 0) + q);
}

function scaleRecipe(recipe: readonly DishIngredient[], units: number, cat: Catalogue): Quantities {
  const out: Quantities = new Map();
  for (const x of recipe) out.set(x.ingredient_id, x.qty_per_serving * scaleFor(ing(cat, x.ingredient_id).scaling, units));
  return out;
}

export interface Batch {
  dish_id: string;
  slots: MealSlot[];          // sittings this one batch serves: a thali sabzi carried forward serves two
  portions: number;           // eater units × sittings
  cooked_for: number;         // portions after the batch floor (≥ portions)
  floor_applied: boolean;
  quantities: Quantities;     // as-bought, base units
}

/**
 * One batch of a dish: portions = eater units × sittings. The dal and vegetable floors raise the
 * batch, never the portion: a single person still cooks ~90 g dal and eats it over two days.
 */
export function batchFor(dish: Dish, slots: MealSlot[], units: number, cat: Catalogue): Batch {
  const recipe = perUnitRecipe(dish, cat);
  const portions = units * slots.length;
  let cookedFor = portions;
  const group = dish.texture === 'standalone' ? null : primaryGroup(dish, cat);
  if (group === 'pulse' || group === 'vegetable') {
    const perUnit = recipe.filter((x) => ing(cat, x.ingredient_id).food_group === group).reduce((s, x) => s + x.qty_per_serving, 0);
    const floor = group === 'pulse' ? BATCH_FLOOR.pulse_g : BATCH_FLOOR.vegetable_g;
    if (perUnit * portions < floor) cookedFor = floor / perUnit;
  }
  return {
    dish_id: dish.id, slots, portions, cooked_for: cookedFor, floor_applied: cookedFor > portions,
    quantities: scaleRecipe(recipe, cookedFor, cat),
  };
}

/** Rotis and rice are made fresh at every sitting: one base batch per sitting, never shared. */
export const baseFor = (base: Base, units: number, cat: Catalogue): Quantities => scaleRecipe(base.ingredients, units, cat);

export type AccompanimentId = Accompaniment['id'];

/** Savoury sides that never go with a sweet dish (pickle would be one too; none is seeded). */
const SAVOURY_SIDES: ReadonlySet<AccompanimentId> = new Set<AccompanimentId>(['dahi', 'coconut-chutney', 'green-chutney']);

/**
 * What goes alongside a meal and is bought for it:
 *  - lunch (any cooked meal): dahi or raita, unless a dish already carries curd (kadhi, curd rice,
 *    paratha with dahi), and a kachumber salad
 *  - papad with khichdi and pulao, at any sitting
 *  - each dish's own pairings at any sitting (Dish.pairs_with): idli and dosa with sambar and coconut
 *    chutney, chilla with green chutney. This is how breakfast gets what lunch already had.
 *  - never dahi or chutney with a sweet dish
 * Snacks and leftovers get nothing.
 */
export function accompanimentsFor(meal: Meal, cat: Catalogue): AccompanimentId[] {
  if (meal.shape === 'leftovers' || meal.slot === 'snack') return [];
  const ds = mealDishIds(meal).map((id) => {
    const d = cat.dishes.get(id);
    if (!d) throw new Error(`Unknown dish '${id}'`);
    return d;
  });
  const out: AccompanimentId[] = [];
  if (meal.slot === 'lunch') {
    if (!ds.some((d) => d.ingredients.some((x) => x.ingredient_id === 'curd'))) out.push('dahi');
    out.push('salad');
  }
  if (ds.some((d) => d.with_papad)) out.push('papad');
  for (const d of ds) for (const p of d.pairs_with ?? []) if (!out.includes(p)) out.push(p);
  return ds.some((d) => d.breakfast?.is_sweet) ? out.filter((a) => !SAVOURY_SIDES.has(a)) : out;
}

export interface DayCooking {
  date: string;
  batches: Batch[];
  bases: { slot: MealSlot; base_id: string; quantities: Quantities }[];
  accompaniments: { slot: MealSlot; id: AccompanimentId; quantities: Quantities }[];
  /** Lunch + dinner cooking time (breakfast and snack are separate short jobs). */
  cook_mins: number;
}

/**
 * Groups a day's meals into cooking: each dish cooked once for every sitting it serves (a thali sabzi
 * carried forward to dinner is one batch for two sittings), bases and accompaniments per sitting.
 */
export function cookingFor(day: Day, household: Household, cat: Catalogue): DayCooking {
  const units = eaterUnits(household.members);
  const bySlot = new Map<string, MealSlot[]>();
  const out: DayCooking = { date: day.date, batches: [], bases: [], accompaniments: [], cook_mins: cookMinutes(day, cat) };
  for (const slot of SLOT_ORDER) {
    const meal = day.meals[slot];
    if (!meal) continue;
    for (const id of mealDishIds(meal)) bySlot.set(id, [...(bySlot.get(id) ?? []), slot]);
    const baseId = mealBaseId(meal);
    if (baseId) {
      const base = cat.bases.get(baseId);
      if (!base) throw new Error(`Unknown base '${baseId}'`);
      out.bases.push({ slot, base_id: base.id, quantities: baseFor(base, units, cat) });
    }
    for (const id of accompanimentsFor(meal, cat)) {
      const a = cat.accompaniments.get(id);
      if (!a) throw new Error(`Unknown accompaniment '${id}'`);
      out.accompaniments.push({ slot, id, quantities: scaleRecipe(a.ingredients, units, cat) });
    }
  }
  for (const [dishId, slots] of bySlot) {
    const dish = cat.dishes.get(dishId);
    if (!dish) throw new Error(`Unknown dish '${dishId}'`);
    out.batches.push(batchFor(dish, slots, units, cat));
  }
  return out;
}

// ─── Grocery list and cost ────────────────────────────────────────────────────────────────────

export interface GroceryLine {
  ingredient_id: string;
  qty: number;                  // as-bought, base unit, needed this week
  cadence: 'weekly' | 'monthly';
  volatile: boolean;
  pack_size: number;
  /** weekly: packs to buy this week. monthly: packs for a month's stock-up at this week's rate. */
  packs: number;
  /** weekly: packs × pack price. monthly: this week's amortised share of consumption. Integer paise, ESTIMATE. */
  cost_paise: number;
}

export interface GroceryList {
  lines: GroceryLine[];
  total_paise: number;
  weekly_paise: number;
  monthly_amortised_paise: number;
}

export function groceryList(cooking: readonly DayCooking[], cat: Catalogue): GroceryList {
  const totals: Quantities = new Map();
  for (const d of cooking) {
    for (const b of d.batches) addInto(totals, b.quantities);
    for (const b of d.bases) addInto(totals, b.quantities);
    for (const a of d.accompaniments) addInto(totals, a.quantities);
  }
  const lines: GroceryLine[] = [];
  for (const [id, qty] of totals) {
    const i = ing(cat, id);
    const price = cat.prices.get(id);
    if (!price) throw new Error(`No price for '${id}'`);
    const eps = 1e-9; // float dust must not buy an extra pack
    const line: GroceryLine =
      i.cadence === 'weekly'
        ? { ingredient_id: id, qty, cadence: 'weekly', volatile: i.volatile, pack_size: price.pack_size,
            packs: Math.ceil(qty / price.pack_size - eps), cost_paise: 0 }
        : { ingredient_id: id, qty, cadence: 'monthly', volatile: i.volatile, pack_size: price.pack_size,
            packs: Math.ceil((qty * WEEKS_PER_MONTH) / price.pack_size - eps),
            cost_paise: Math.round((qty * price.pack_price_paise) / price.pack_size) };
    if (line.cadence === 'weekly') line.cost_paise = line.packs * price.pack_price_paise;
    lines.push(line);
  }
  lines.sort((a, b) => (a.cadence === b.cadence ? b.cost_paise - a.cost_paise : a.cadence === 'weekly' ? -1 : 1));
  const weekly = lines.filter((l) => l.cadence === 'weekly').reduce((s, l) => s + l.cost_paise, 0);
  const monthly = lines.filter((l) => l.cadence === 'monthly').reduce((s, l) => s + l.cost_paise, 0);
  return { lines, total_paise: weekly + monthly, weekly_paise: weekly, monthly_amortised_paise: monthly };
}

/** Marginal per-large-adult cost of one meal option, for planner scoring only (not for display). */
export function perUnitCostPaise(recipe: readonly DishIngredient[], cat: Catalogue): number {
  let p = 0;
  for (const x of recipe) {
    const price = cat.prices.get(x.ingredient_id);
    if (!price) throw new Error(`No price for '${x.ingredient_id}'`);
    p += (x.qty_per_serving * price.pack_price_paise) / price.pack_size;
  }
  return p;
}

// ─── Standalone sanity check ──────────────────────────────────────────────────────────────────

/**
 * Standalones keep recipe quantities, but recipes are not trusted unchecked: two mainstream recipe
 * sites differ 4× on dal per person. A standalone is the whole meal, so it may exceed the per-sitting
 * table (khichdi at 50 g dal against 22 g is fine), but not by restaurant margins.
 */
export const STANDALONE_MAX_MULTIPLE = { protein_or_veg: 2.5, cereal: 1.25 } as const;
const CEREAL_TABLE: Record<string, number> = { 'rice': 80, 'basmati-rice': 80, 'atta': 90 };

export interface PortionCheck {
  group: 'pulse' | 'paneer' | 'egg' | 'meat' | 'fish' | 'vegetable' | 'rice' | 'atta';
  edible_per_person: number;   // g, or pieces for egg
  table: number;
  multiple: number;
  limit: number;
}

export function standalonePortionChecks(dish: Dish, cat: Catalogue): PortionCheck[] {
  if (dish.texture !== 'standalone') return [];
  const out: PortionCheck[] = [];
  const byGroup = new Map<string, { edible: number; target: number }>();
  for (const x of dish.ingredients) {
    const i = ing(cat, x.ingredient_id);
    if (CEREAL_TABLE[i.id] !== undefined) {
      const group = i.id === 'atta' ? 'atta' : 'rice';
      const t = CEREAL_TABLE[i.id]!;
      out.push({ group, edible_per_person: x.qty_per_serving, table: t, multiple: x.qty_per_serving / t, limit: STANDALONE_MAX_MULTIPLE.cereal });
      continue;
    }
    if (!['pulse', 'paneer', 'egg', 'meat', 'fish', 'vegetable'].includes(i.food_group)) continue;
    const edible = x.qty_per_serving * i.yield_factor;
    const g = byGroup.get(i.food_group) ?? { edible: 0, target: 0 };
    g.edible += edible;
    g.target += edible * edibleTarget(i); // weighted below by edible share
    byGroup.set(i.food_group, g);
  }
  for (const [group, g] of byGroup) {
    const table = g.target / g.edible; // edible-weighted table figure (matters for mixed vegetables)
    out.push({ group: group as PortionCheck['group'], edible_per_person: g.edible, table, multiple: g.edible / table, limit: STANDALONE_MAX_MULTIPLE.protein_or_veg });
  }
  return out;
}

// ─── Intake: the week checked against measured consumption ─────────────────────────────────────

/**
 * Pulses a large adult eats per day across the week, from re-based portions as eaten: every dish at
 * every sitting (a carried-forward sabzi too) plus accompaniments (sambar with idli, papad). Batch-floor
 * surplus and the leftovers night are not counted. The planner's primary pulse metric, compared with
 * PULSE_MEASURED_G_PER_DAY.
 */
export function pulseGramsPerAdultDay(week: Week, cat: Catalogue): number {
  const isPulse = (id: string) => cat.ingredients.get(id)?.food_group === 'pulse';
  let g = 0;
  for (const day of week.days)
    for (const meal of Object.values(day.meals)) {
      if (meal.shape === 'leftovers') continue;
      for (const id of mealDishIds(meal))
        for (const x of perUnitRecipe(cat.dishes.get(id)!, cat)) if (isPulse(x.ingredient_id)) g += x.qty_per_serving;
      for (const a of accompanimentsFor(meal, cat))
        for (const x of cat.accompaniments.get(a)?.ingredients ?? []) if (isPulse(x.ingredient_id)) g += x.qty_per_serving;
    }
  return week.days.length ? g / week.days.length : 0;
}

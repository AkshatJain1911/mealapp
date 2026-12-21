import type { Dish } from '@mealapp/data';
import type { Catalogue, Day, Diet, FoodRegion, Household, Meal, MealSlot, Week } from './types';
import { CUISINE_REGIONS, dietAllows, effectiveDiet } from './types';
import { cerealRegime, householdBudgetWeeklyPaise, nonvegSittingsPerWeek, riceCapPerDay } from './household';
import { consumesRice, validateWeek } from './validate';
import { cookingFor, groceryList, perUnitCostPaise, perUnitRecipe, primaryGroup, type DayCooking, type GroceryList } from './quantities';

// ─── Rules and tunables (reasoned, not measured: see ASSUMPTIONS) ─────────────────────────────

/** A sabzi may not recur within this many days after it was served (4-day cycle). */
export const SABZI_GAP_DAYS = 3;
/** Variety: a dish is cooked on at most this many days a week, relaxed only in a slot with nothing left. */
export const MAX_DAYS_PER_DISH = 2;
/** Paneer is a treat: at most this many sittings a week, across all paneer dishes. */
export const PANEER_SITTINGS_PER_WEEK = 1;
/** Options per slot carried into the lunch × dinner pairing. */
const TOP_K = 30;
/**
 * The budget is a CEILING, never a target. The planner never picks dishes to use budget up. Only if
 * the natural week costs more than the ceiling does it lean cheaper, through these tilts, in order.
 */
const CHEAPER_TILTS = [-0.5, -1, -1.5];
const COST_TERM_CLAMP = 1;

const W = {
  noise: 1.0,          // random preference per dish, for variety between seeds
  shapeNoise: 0.5,     // random preference per meal shape, so rice and roti meals share a mixed week
  repeat: 0.8,         // per earlier day this dish was cooked this week
  nonvegUrgency: 2.0,  // pulls non-veg in while the household is below its weekly minimum
  region: {
    wheat_led: { rice: -2.0, riceDinner: -1.0, riceStandalone: -1.0, roti: 0 },
    mixed: { rice: 0, riceDinner: -0.5, riceStandalone: 0, roti: 0 },
    rice_led: { rice: 0, riceDinner: 0, riceStandalone: 0, roti: -1.0 },
  } satisfies Record<FoodRegion, Record<string, number>>,
};

// ─── Result ───────────────────────────────────────────────────────────────────────────────────

export interface BudgetOutcome {
  ceiling_paise: number;
  total_paise: number;                // ESTIMATE until a provider quote returns
  status: 'within_budget' | 'over_budget';
  /** Ceiling − total when within budget: a good result, shown as savings. 0 when over. */
  under_budget_paise: number;
  /** Total − ceiling when even the cheapest valid week is over. 0 when within. */
  over_budget_paise: number;
}

export type PlanWarning =
  | { code: 'thin_pool'; slot: MealSlot; dishes: number }                    // fewer than 3 dishes fit this slot
  | { code: 'repeat_cap_relaxed'; date: string; dish_ids: string[] }         // pool too thin for the variety cap
  | { code: 'nonveg_below_default'; planned: number; default_min: number };  // not enough non-veg days or options

export interface PlanResult {
  week: Week;
  cooking: DayCooking[];
  grocery: GroceryList;
  budget: BudgetOutcome;
  region: FoodRegion;
  warnings: PlanWarning[];
}

export interface PlanOptions {
  week_of: string;            // Monday, IST
  seed?: number;
}

// ─── Pool and options ─────────────────────────────────────────────────────────────────────────

/** Diet (household-level) and cuisine filter. Pan-India dishes are always in. Veg days filter per day. */
export function dishPool(h: Household, cat: Catalogue): Dish[] {
  const regions = new Set(h.cuisines.flatMap((c) => CUISINE_REGIONS[c]));
  return [...cat.dishes.values()].filter(
    (d) => dietAllows(h.diet, d.type) &&
      (h.cuisines.length === 0 || d.regions.includes('pan_indian') || d.regions.some((r) => regions.has(r))),
  );
}

interface Option {
  meal: Meal;
  dish: Dish;
  cost: number;               // per large adult, paise (float; scoring only)
  sabzi: boolean;
  nonveg: boolean;
  paneer: boolean;
}

function optionsFor(slot: MealSlot, pool: readonly Dish[], diet: Diet, cat: Catalogue): Option[] {
  const out: Option[] = [];
  const rotiBases = [...cat.bases.values()].filter((b) => b.kind === 'roti');
  const riceBases = [...cat.bases.values()].filter((b) => b.kind === 'rice');
  for (const dish of pool) {
    if (!dish.meal_slots.includes(slot) || !dietAllows(diet, dish.type)) continue;
    const dishCost = perUnitCostPaise(perUnitRecipe(dish, cat), cat);
    const group = primaryGroup(dish, cat);
    const tags = {
      dish,
      sabzi: dish.texture !== 'standalone' && group === 'vegetable',
      nonveg: dish.type === 'nonveg',
      paneer: dish.ingredients.some((x) => x.ingredient_id === 'paneer'),
    };
    if (dish.texture === 'standalone') {
      out.push({ ...tags, meal: { shape: 'standalone', slot, dish_id: dish.id }, cost: dishCost });
      continue;
    }
    if (dish.bases.includes('roti'))
      for (const b of rotiBases)
        out.push({ ...tags, meal: { shape: 'roti', slot, base_id: b.id, dish_id: dish.id }, cost: dishCost + perUnitCostPaise(b.ingredients, cat) });
    if (dish.bases.includes('rice') && dish.texture === 'gravy' && slot !== 'breakfast')
      for (const b of riceBases)
        out.push({ ...tags, meal: { shape: 'rice', slot, base_id: b.id, dish_id: dish.id }, cost: dishCost + perUnitCostPaise(b.ingredients, cat) });
  }
  return out;
}

// ─── Deterministic randomness ─────────────────────────────────────────────────────────────────

function hash(seed: number, ...parts: (string | number)[]): number {
  let h = 2166136261 ^ seed;
  for (const ch of parts.join('|')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// ─── Building a week ──────────────────────────────────────────────────────────────────────────

function buildWeek(h: Household, cat: Catalogue, pool: readonly Dish[], weekOf: string, seed: number, tilt: number) {
  const region = cerealRegime(h);
  const riceCap = riceCapPerDay(region);
  const rw = W.region[region];
  const nonvegTarget = nonvegSittingsPerWeek(h);
  const slots = (['breakfast', 'lunch', 'dinner'] as const).filter((s) => h.slots.includes(s));
  const daysCooked = new Map<string, number>();
  const sabziLastDay = new Map<string, number>();
  let nonvegSittings = 0;
  let paneerSittings = 0;
  const days: Day[] = [];
  const warnings: PlanWarning[] = [];

  for (let di = 0; di < 7; di++) {
    const date = addDays(weekOf, di);
    const diet = effectiveDiet(h, date);
    const opts = new Map(slots.map((s) => [s, optionsFor(s, pool, diet, cat)] as const));
    const all = [...opts.values()].flat();
    const median = all.map((o) => o.cost).sort((a, b) => a - b)[Math.floor(all.length / 2)] || 1;
    const nonvegShort = Math.max(0, nonvegTarget.min - nonvegSittings);

    const mealScore = (o: Option): number => {
      const costTerm = Math.max(-COST_TERM_CLAMP, Math.min(COST_TERM_CLAMP, o.cost / median - 1));
      let s = W.noise * hash(seed, di, o.dish.id) + W.shapeNoise * hash(seed, di, o.meal.slot, o.meal.shape)
        + tilt * costTerm - W.repeat * (daysCooked.get(o.dish.id) ?? 0);
      if (o.meal.shape === 'rice') s += rw.rice + (o.meal.slot === 'dinner' ? rw.riceDinner : 0);
      if (o.meal.shape === 'roti' && o.meal.slot !== 'breakfast') s += rw.roti;
      if (o.meal.shape === 'standalone' && o.dish.counts_as_rice_meal) s += rw.riceStandalone;
      if (o.nonveg && nonvegShort > 0) s += (W.nonvegUrgency * nonvegShort) / (7 - di);
      return s;
    };

    const blocked = (o: Option) =>
      (o.sabzi && di - (sabziLastDay.get(o.dish.id) ?? -99) <= SABZI_GAP_DAYS) ||
      (o.nonveg && nonvegSittings >= nonvegTarget.max) ||
      (o.paneer && paneerSittings >= PANEER_SITTINGS_PER_WEEK);

    /** Variety cap applies per slot; it is relaxed only in a slot that has nothing else left. */
    const relaxedSlots: MealSlot[] = [];
    const eligible = (s: MealSlot) => {
      const pick = (relax: boolean) =>
        (opts.get(s) ?? []).filter((o) => !blocked(o) && (relax || (daysCooked.get(o.dish.id) ?? 0) < MAX_DAYS_PER_DISH))
          .map((o) => ({ o, score: mealScore(o) })).sort((a, b) => b.score - a.score).slice(0, TOP_K);
      const strict = pick(false);
      if (strict.length > 0) return strict;
      relaxedSlots.push(s);
      return pick(true);
    };

    /** One cooking session: every dish in the day is different; weekly caps hold across the day. */
    const dayOk = (chosen: Option[]): boolean => {
      if (new Set(chosen.map((o) => o.dish.id)).size !== chosen.length) return false;
      if (chosen.filter((o) => consumesRice(o.meal, cat)).length > riceCap) return false;
      if (nonvegSittings + chosen.filter((o) => o.nonveg).length > nonvegTarget.max) return false;
      if (paneerSittings + chosen.filter((o) => o.paneer).length > PANEER_SITTINGS_PER_WEEK) return false;
      return true;
    };

    // Breakfast is chosen first (it never takes rice); lunch × dinner are chosen together.
    let base: Option[] = [];
    let baseScore = 0;
    if (slots.includes('breakfast')) {
      const b = eligible('breakfast')[0];
      if (!b) throw new Error(`No breakfast fits ${date}: the dish pool is too small for these rules`);
      base = [b.o];
      baseScore = b.score;
    }
    const L = slots.includes('lunch') ? eligible('lunch') : [null];
    const D = slots.includes('dinner') ? eligible('dinner') : [null];
    let best: { set: Option[]; score: number } | null = null;
    for (const l of L) for (const d of D) {
      const set = [...base, ...(l ? [l.o] : []), ...(d ? [d.o] : [])];
      if (set.length !== slots.length || !dayOk(set)) continue;
      const sc = baseScore + (l?.score ?? 0) + (d?.score ?? 0);
      if (!best || sc > best.score) best = { set, score: sc };
    }
    if (!best) throw new Error(`No valid day could be built for ${date}: the dish pool is too small for these rules`);
    const chosen = best.set;

    if (relaxedSlots.length) {
      const over = chosen.map((o) => o.dish.id).filter((id) => (daysCooked.get(id) ?? 0) >= MAX_DAYS_PER_DISH);
      if (over.length) warnings.push({ code: 'repeat_cap_relaxed', date, dish_ids: over });
    }
    for (const o of chosen) {
      daysCooked.set(o.dish.id, (daysCooked.get(o.dish.id) ?? 0) + 1);
      if (o.sabzi) sabziLastDay.set(o.dish.id, di);
      if (o.nonveg) nonvegSittings++;
      if (o.paneer) paneerSittings++;
    }
    days.push({ date, meals: Object.fromEntries(chosen.map((o) => [o.meal.slot, o.meal])) });
  }
  if (nonvegSittings < nonvegTarget.min) warnings.push({ code: 'nonveg_below_default', planned: nonvegSittings, default_min: nonvegTarget.min });
  return { week: { week_of: weekOf, days } satisfies Week, warnings };
}

/**
 * Plans a week: filters the pool, builds each day as one cooking session (a different dish at each
 * sitting), computes batch quantities and the grocery list, and reports cost against the budget.
 *
 * The budget is a ceiling, not a target. The natural week is returned as is, and money left over is
 * reported as savings. Only if that week exceeds the ceiling does the planner lean cheaper. If no
 * valid week fits, it returns the cheapest one with status 'over_budget'. It never hides a miss and
 * never inflates portions or picks dishes to use budget up.
 *
 * TODO(prices): seed prices are unverified estimates; check against real Instamart prices first.
 * TODO(essentials): milk, curd and fruit are real weekly spend and are not in the plan yet.
 * These two are the likely reasons a week comes in far under budget, in that order.
 */
export function planWeek(h: Household, cat: Catalogue, opts: PlanOptions): PlanResult {
  const seed = opts.seed ?? 1;
  const ceiling = householdBudgetWeeklyPaise(h);
  const pool = dishPool(h, cat);

  const build = (tilt: number) => {
    const { week, warnings } = buildWeek(h, cat, pool, opts.week_of, seed, tilt);
    const cooking = week.days.map((d) => cookingFor(d, h, cat));
    const grocery = groceryList(cooking, cat);
    return { week, warnings, cooking, grocery, total: grocery.total_paise };
  };

  let chosen = build(0);
  if (chosen.total > ceiling) {
    for (const tilt of CHEAPER_TILTS) {
      const c = build(tilt);
      if (c.total < chosen.total) chosen = c;
      if (chosen.total <= ceiling) break;
    }
  }

  const violations = validateWeek(chosen.week, h, cat);
  if (violations.length) throw new Error(`Planner produced an invalid week: ${JSON.stringify(violations)}`);

  const warnings: PlanWarning[] = [...chosen.warnings];
  for (const slot of h.slots) {
    const n = new Set(optionsFor(slot, pool, h.diet, cat).map((o) => o.dish.id)).size;
    if (n < 3) warnings.unshift({ code: 'thin_pool', slot, dishes: n });
  }

  const within = chosen.total <= ceiling;
  return {
    week: chosen.week,
    cooking: chosen.cooking,
    grocery: chosen.grocery,
    region: cerealRegime(h),
    warnings,
    budget: {
      ceiling_paise: ceiling,
      total_paise: chosen.total,
      status: within ? 'within_budget' : 'over_budget',
      under_budget_paise: within ? ceiling - chosen.total : 0,
      over_budget_paise: within ? 0 : chosen.total - ceiling,
    },
  };
}

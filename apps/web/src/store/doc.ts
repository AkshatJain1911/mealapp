/**
 * The one saved document behind Today, Week and Groceries, and how it is checked, rolled over to a
 * new week and migrated from the v1 keys. Pure: no window, no React. The runtime is app-store.ts.
 *
 * Two parts:
 *  - `week`: this week only (the plan, grocery ticks, order status, what was cooked…). Reset when the
 *    week changes.
 *  - everything else (the "never" list, ratings, my recipes) is kept across weeks.
 */
import { NO_PICKS, type Picks } from '@/groceries/compare';
import type { StoreId } from '@/groceries/store/types';
import { planSource as src } from '@/plan/source';
import type { PlanState } from '@/plan/types';
import { isRecipe, type MyRecipe } from '@/recipes/types';

export const DOC_KEY = 'mealapp.v2';
export const V1_PLAN_KEY = 'mealapp.plan.v1';
export const V1_GROCERIES_KEY = 'mealapp.groceries.v1';
/** v1 only ever saved the design's mock week. */
const V1_WEEK_OF = '2026-12-28';

export type Rating = 'love' | 'ok' | 'never';
export type MealKey = `${number}:${'breakfast' | 'lunch' | 'snack' | 'dinner'}`;

/** What went to an app with "Open … to pay". Not bought until the user says so. */
export interface SentOrder {
  store: StoreId;
  /** Ingredient id → packs sent (packs × quantity). */
  items: Record<string, number>;
  /** Ran out while filling, or not sold there. */
  missing: string[];
  total_paise: number;
  at: string;
}

/**
 * Order status: none (not ordered), sent (sent to the app, unconfirmed) or bought. `bought` adds up
 * across orders this week: what the household has. `missing` is what the last confirmed order lacked.
 */
export interface Order {
  status: 'none' | 'sent' | 'bought';
  sent: SentOrder | null;
  bought: Record<string, number>;
  missing: string[];
}

/** Items a "Something new" pick needs, until the user deals with them. */
export interface Need {
  key: MealKey;
  dish_id: string;
  ids: string[];
  cost_paise: number;
}

/**
 * Where this week's setup is: the plan (`/plan`), the groceries (`/groceries`), or done. Done after
 * "Open … to pay" or "I'll order later". Null: not started, because there is no plan this week (back
 * after a break): Today offers to plan, and that starts setup.
 */
export type SetupStep = 'plan' | 'groceries' | 'done';

export interface WeekDoc {
  week_of: string;
  /** Null: no plan this week yet. */
  plan: PlanState | null;
  picks: Picks;
  store: StoreId | null;
  order: Order;
  /** Meals finished in cooking mode, or confirmed eaten. */
  cooked: Record<string, true>;
  /** Meals where Start cooking was tapped. */
  started: Record<string, true>;
  /** Meals eaten out or ordered in. Also skipped in the plan. */
  out: Record<string, true>;
  /** Dates (IST) on which "Did you skip lunch?" was answered. */
  asked: Record<string, true>;
  /** This week's dinner ratings, by meal key. */
  rated: Record<string, Rating>;
  /** Dates the soak reminder was dealt with. */
  soaked: Record<string, true>;
  need: Need | null;
  /** "Just help me with tonight", with no plan: one dinner. */
  tonight: { day: number; dish_id: string } | null;
  /** Kept last, so a document saved before this field existed serialises in the same key order. */
  setup: SetupStep | null;
}

export interface AppDoc {
  v: 2;
  week: WeekDoc;
  never: Record<string, true>;
  /** By dish id. "Loved it" is kept for the planner to use later. */
  ratings: Record<string, Rating>;
  recipes: Record<string, MyRecipe>;
}

export const NO_ORDER: Order = { status: 'none', sent: null, bought: {}, missing: [] };

export function emptyWeek(weekOf: string, setup: SetupStep | null = null): WeekDoc {
  return {
    week_of: weekOf, plan: null, picks: NO_PICKS, store: null, order: NO_ORDER,
    cooked: {}, started: {}, out: {}, asked: {}, rated: {}, soaked: {}, need: null, tonight: null, setup,
  };
}

/** A first-time household: setup starts at the plan. */
export const emptyDoc = (weekOf: string): AppDoc => ({ v: 2, week: emptyWeek(weekOf, 'plan'), never: {}, ratings: {}, recipes: {} });

const SETUP_STEPS: readonly (SetupStep | null)[] = ['plan', 'groceries', 'done', null];

/**
 * The saved setup step. A document from before setup was saved has none: a household with a plan
 * has finished setup; without one, nothing is started.
 */
export function setupOf(week: { setup?: unknown; plan?: unknown }): SetupStep | null {
  if (week.setup === undefined) return week.plan ? 'done' : null;
  return SETUP_STEPS.includes(week.setup as SetupStep | null) ? (week.setup as SetupStep | null) : week.plan ? 'done' : null;
}

/** The plan as screens use it: the "never" list is the document's, kept across weeks. */
export function planOf(doc: AppDoc): PlanState | null {
  return doc.week.plan ? { ...doc.week.plan, never: doc.never } : null;
}

/** The document with a new plan. A plan change can add to "never" (Never suggest on /plan). */
export function withPlan(doc: AppDoc, plan: PlanState | null): AppDoc {
  return { ...doc, never: plan ? { ...plan.never } : doc.never, week: { ...doc.week, plan } };
}

export type FreshFor = (weekOf: string) => PlanState;

// ─── Checks ──────────────────────────────────────────────────────────────────────────────────

const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isFlags = (v: unknown): v is Record<string, true> => obj(v) && Object.values(v).every((x) => x === true);
const isCounts = (v: unknown, max = 99): v is Record<string, number> =>
  obj(v) && Object.values(v).every((x) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max);
const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
const RATINGS: readonly string[] = ['love', 'ok', 'never'];
const isRatings = (v: unknown): v is Record<string, Rating> => obj(v) && Object.values(v).every((x) => RATINGS.includes(x as string));

/** A plan is used only if it is for this week and every dish in it still exists. */
export function validPlan(raw: unknown, fresh: PlanState): raw is PlanState {
  if (!obj(raw)) return false;
  const r = raw as Partial<PlanState>;
  if (!r.week || r.week.week_of !== fresh.week.week_of || !Array.isArray(r.week.days) || r.week.days.length !== fresh.week.days.length) return false;
  if (!isFlags(r.picks) || !isFlags(r.skipped) || !isFlags(r.never) || typeof r.spins !== 'number') return false;
  const state = r as PlanState;
  return state.week.days.every((d, i) => {
    if (!obj(d) || typeof d.date !== 'string' || !obj(d.meals)) return false;
    const dd = src.dayDishes(state, i);
    return Object.entries(d.meals).every(([slot, m]) => {
      if (!m) return true;
      if (slot === 'lunch') return dd.dal !== null || dd.sabzi !== null;
      return dd[slot as 'breakfast' | 'snack' | 'dinner'] !== null;
    });
  });
}

export function validPicks(v: unknown): v is Picks {
  if (!obj(v)) return false;
  const p = v as Partial<Picks>;
  return isFlags(p.off) && isCounts(p.qty) && Object.values(p.qty).every((x) => Number.isInteger(x) && x >= 1) &&
    isFlags(p.basics) && typeof p.local === 'boolean' && (p.again === undefined || isFlags(p.again));
}

function validOrder(v: unknown): v is Order {
  if (!obj(v)) return false;
  const o = v as Partial<Order>;
  if (o.status !== 'none' && o.status !== 'sent' && o.status !== 'bought') return false;
  if (!isCounts(o.bought, 9999) || !isStrings(o.missing)) return false;
  if (o.sent === null) return o.status !== 'sent';
  const s = o.sent as Partial<SentOrder> | undefined;
  return !!s && typeof s.store === 'string' && isCounts(s.items, 9999) && isStrings(s.missing) &&
    typeof s.total_paise === 'number' && typeof s.at === 'string';
}

function validNeed(v: unknown): v is Need | null {
  if (v === null) return true;
  if (!obj(v)) return false;
  const n = v as Partial<Need>;
  return typeof n.key === 'string' && typeof n.dish_id === 'string' && isStrings(n.ids) && typeof n.cost_paise === 'number';
}

function validWeek(v: unknown, weekOf: string, freshFor: FreshFor): v is WeekDoc {
  if (!obj(v)) return false;
  const w = v as Partial<WeekDoc>;
  if (w.week_of !== weekOf) return false;
  if (w.plan !== null && !validPlan(w.plan, freshFor(weekOf))) return false;
  const tonight = w.tonight;
  return validPicks(w.picks) && (w.store === null || typeof w.store === 'string') && validOrder(w.order) &&
    isFlags(w.cooked) && isFlags(w.started) && isFlags(w.out) && isFlags(w.asked) && isRatings(w.rated) && isFlags(w.soaked) &&
    validNeed(w.need) && SETUP_STEPS.includes(setupOf(w)) &&
    (tonight === null || (obj(tonight) && Number.isInteger(tonight.day) && typeof tonight.dish_id === 'string' && !!src.dish(tonight.dish_id)));
}

/** Recipes kept: the well-formed ones, for dishes that still exist. A bad entry is dropped, not the rest. */
function cleanRecipes(v: unknown): Record<string, MyRecipe> {
  if (!obj(v)) return {};
  return Object.fromEntries(Object.entries(v).filter(([id, r]) => isRecipe(r, id) && !!src.dish(id))) as Record<string, MyRecipe>;
}

// ─── Reading a saved document ────────────────────────────────────────────────────────────────

export type ParseResult =
  | { kind: 'ok'; doc: AppDoc }
  /** Valid, but saved in an earlier week: rolled over to this one. */
  | { kind: 'rolled'; doc: AppDoc }
  | { kind: 'bad' };

/**
 * A saved v2 document. A document from an earlier week keeps its cross-week parts and starts a new
 * week. A bad `week` part (a dish that no longer exists) is replaced by a fresh one, keeping the rest.
 */
export function parseDoc(json: string | null, weekOf: string, freshFor: FreshFor): ParseResult {
  if (json === null) return { kind: 'bad' };
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { kind: 'bad' };
  }
  if (!obj(raw) || raw.v !== 2 || !isFlags(raw.never) || !isRatings(raw.ratings) || !obj(raw.week)) return { kind: 'bad' };
  // Same key order as emptyDoc, so a document read back serialises exactly as it was written.
  const make = (week: WeekDoc): AppDoc => ({ v: 2, week, never: raw.never as Record<string, true>, ratings: raw.ratings as Record<string, Rating>, recipes: cleanRecipes(raw.recipes) });
  const week = raw.week as Partial<WeekDoc>;
  if (week.week_of !== weekOf) {
    const prevWeek = typeof week.week_of === 'string' ? week.week_of : '';
    return { kind: 'rolled', doc: rollover(make(emptyWeek(prevWeek)), weekOf, freshFor, prevWeek, week.plan != null) };
  }
  // A week that no longer checks out gets a fresh plan. It had a saved plan, so setup counts as done.
  if (!validWeek(week, weekOf, freshFor)) return { kind: 'rolled', doc: make({ ...emptyWeek(weekOf, 'done'), plan: freshPlan(weekOf, freshFor, raw.never as Record<string, true>) }) };
  return { kind: 'ok', doc: make({ ...week, setup: setupOf(week) }) };
}

/** A fresh week's plan, with this household's "never" dishes swapped for their best-fit alternative. */
export function freshPlan(weekOf: string, freshFor: FreshFor, never: Record<string, true>): PlanState {
  let p: PlanState = { ...freshFor(weekOf), never };
  p.week.days.forEach((_, day) => {
    for (const slot of ['breakfast', 'dal', 'sabzi', 'snack', 'dinner'] as const) {
      const cur = src.currentDish(p, day, slot);
      if (!cur || !never[cur.id]) continue;
      if (slot === 'dinner' && src.dayDishes(p, day).carry) continue; // follows the lunch sabzi
      const alt = src.getAlternatives(p, day, slot)[0];
      if (alt) p = { ...src.applySwap(p, day, slot, alt.dish.id).state, picks: p.picks };
    }
  });
  return { ...p, picks: {}, never };
}

/**
 * A new week. Straight after last week (the user was here on Sunday) the new week is planned, as the
 * Sunday preview promised, and setup starts again at that plan. After a break there is no plan and
 * setup isn't started: Today offers to plan from today.
 */
export function rollover(doc: AppDoc, weekOf: string, freshFor: FreshFor, prevWeekOf: string, hadPlan: boolean): AppDoc {
  const consecutive = hadPlan && addDays(prevWeekOf, 7) === weekOf;
  return { ...doc, week: { ...emptyWeek(weekOf, consecutive ? 'plan' : null), plan: consecutive ? freshPlan(weekOf, freshFor, doc.never) : null } };
}

const addDays = (iso: string, n: number): string => {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return '';
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// ─── Migration from v1 ───────────────────────────────────────────────────────────────────────

/** A plan saved for another week, moved onto `weekOf`: same dishes and choices, this week's dates. */
export function rebaseWeek(plan: PlanState, weekOf: string): PlanState {
  return { ...plan, week: { ...plan.week, week_of: weekOf, days: plan.week.days.map((d, i) => ({ ...d, date: addDays(weekOf, i) })) } };
}

/**
 * v1 → v2. The v1 plan (always dated 28 Dec 2026, the mock week) becomes THIS week, with its swaps,
 * skips, picks and "never" list. Grocery ticks come along if they were saved for that same plan.
 * A v1 plan that no longer checks out (a dish removed) falls back to a fresh week, as v1 itself did.
 */
export function migrateV1(planJson: string | null, groceriesJson: string | null, weekOf: string, freshFor: FreshFor): AppDoc {
  const doc = emptyDoc(weekOf);
  let v1WeekOf = V1_WEEK_OF;
  if (planJson !== null) {
    let raw: unknown = null;
    try {
      raw = JSON.parse(planJson);
    } catch {
      raw = null;
    }
    const r = obj(raw) ? (raw as Partial<PlanState>) : null;
    if (r && obj(r.week) && typeof r.week.week_of === 'string') v1WeekOf = r.week.week_of;
    const rebased = r && obj(r.week) && Array.isArray(r.week.days) ? rebaseWeek(r as PlanState, weekOf) : null;
    const fresh = freshFor(weekOf);
    if (rebased && validPlan(rebased, fresh)) {
      doc.never = { ...rebased.never };
      doc.week.plan = rebased;
    } else {
      doc.week.plan = fresh;
    }
    // A household that had saved a plan has finished setup.
    doc.week.setup = 'done';
  }
  if (groceriesJson !== null) {
    try {
      const g = JSON.parse(groceriesJson) as { week_of?: unknown; picks?: unknown; store?: unknown };
      if (obj(g) && g.week_of === v1WeekOf && validPicks(g.picks) && (g.store === null || typeof g.store === 'string')) {
        doc.week.picks = g.picks;
        doc.week.store = (g.store as StoreId | null) ?? null;
      }
    } catch {
      // Unreadable: no ticks carried over.
    }
  }
  return doc;
}

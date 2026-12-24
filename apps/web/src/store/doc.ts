/**
 * The one saved document behind Today, Week and Groceries, and how it is checked, rolled over to a
 * new week and migrated from older saves (v1 keys, and v2 documents in the same key). Pure: no
 * window, no React. The runtime is app-store.ts.
 *
 * Versions: v2 (one store), v3 (money saved, new items), v4 (plans carry the household they were
 * planned for, since the real planner). An older document is read into v4 with nothing lost.
 *
 * Two parts:
 *  - `week`: this week only (the plan, grocery ticks, order status, what was cooked…). Reset when the
 *    week changes.
 *  - everything else (the "never" list, ratings, my recipes, money saved, repeats, ways of eating) is
 *    kept across weeks.
 */
import type { Household, Meal } from '@mealapp/core';
import { NO_PICKS, type Picks } from '@/groceries/compare';
import type { StoreId } from '@/groceries/store/types';
import { wholeWeek } from '@/plan/from-today';
import { planSource as src } from '@/plan/source';
import type { PlanState } from '@/plan/types';
import { isRecipe, type MyRecipe } from '@/recipes/types';

export const DOC_KEY = 'mealapp.v2';
/** The saved text from before an upgrade, kept until the upgraded document reads back correctly. */
export const BACKUP_KEY = 'mealapp.v2.backup';
/** Saved text that couldn't be read, kept rather than dropped (for support; the app starts fresh). */
export const UNREADABLE_KEY = 'mealapp.v2.unreadable';
export const V1_PLAN_KEY = 'mealapp.plan.v1';
export const V1_GROCERIES_KEY = 'mealapp.groceries.v1';
/** The week of a v1 plan that doesn't say (the design's mock week). The real planner's v1 plans say. */
const V1_WEEK_OF = '2026-12-28';

export type Rating = 'love' | 'ok' | 'never';
export type MealKey = `${number}:${'breakfast' | 'lunch' | 'snack' | 'dinner'}`;

/**
 * What the plan needed at the last fixed point: when the week's plan first appeared, then when the
 * main order was sent (or "I have everything"). Packs per ingredient, and the dishes of each meal
 * (`${day}:${slot}` → dish ids) so a new item can say which meal it is for.
 */
export interface Baseline {
  packs: Record<string, number>;
  dishes: Record<string, string[]>;
}

/** The week's first order (everything) or a later one (only what changes added). */
export type OrderKind = 'main' | 'extra';

/** What went to an app with "Open … to pay". Not bought until the user says so. */
export interface SentOrder {
  store: StoreId;
  /** Ingredient id → packs sent (packs × quantity). */
  items: Record<string, number>;
  /** Ran out while filling, or not sold there. */
  missing: string[];
  total_paise: number;
  at: string;
  /** Absent in saves from before v3: read as 'main'. */
  kind?: OrderKind;
  /** "You save ₹X compared with …" as the screen showed it when the order was sent. Counted once confirmed. */
  saving_paise?: number;
  /** The app that saving was compared with. */
  saving_vs?: StoreId;
  /** A main order moves the baseline; "Not yet" puts this one back. */
  baseline_before?: Baseline | null;
  /** Main order: items left out because the household has them (unticked, or for the sabziwala), in packs. */
  home?: Record<string, number>;
}

/** An order the user said went through. Kept for the week, so a later order never hides the first. */
export interface ConfirmedOrder {
  id: string;
  kind: OrderKind;
  store: StoreId;
  items: Record<string, number>;
  total_paise: number;
  saving_paise: number;
  saving_vs?: StoreId;
  at: string;
}

/**
 * Order status: none (not ordered), sent (sent to the app, unconfirmed) or bought. `bought` adds up
 * across confirmed orders this week: what the household has. `missing` is what the last confirmed
 * order lacked. `history`: every confirmed order this week, the main one first.
 */
export interface Order {
  status: 'none' | 'sent' | 'bought';
  sent: SentOrder | null;
  bought: Record<string, number>;
  missing: string[];
  history: ConfirmedOrder[];
  /** Left out of the main order because the household had them: covered, but never spare. */
  home?: Record<string, number>;
}

/**
 * "Just me": one portion of a dish added to a meal, for one person. `by`: a pick, or a way of eating.
 * With `note`, nothing is added: it tells the cook how to make that person's plate of `dish_id`
 * ("Your dal tadka, made without onion or garlic"), and buys nothing.
 */
export interface Addon {
  key: MealKey;
  dish_id: string;
  by: 'want' | WayKey;
  note?: string;
}

export type WayKey = 'protein' | 'light' | 'sugar' | 'jain' | 'vrat' | 'gluten';
export type Who = 'all' | 'me';

/**
 * One meal a way of eating changed for everyone, whole: `before` → `after` (a dish, a base, or the
 * whole meal on a vrat day). Turn off puts `before` back only where the meal is still `after`, so
 * the user's own swaps since then stay.
 */
export interface WayChange {
  day: number;
  meal: 'breakfast' | 'lunch' | 'snack' | 'dinner';
  before: Meal;
  after: Meal;
}

/** The way of eating on this week, and exactly what it changed. */
export interface ActiveWay {
  key: WayKey;
  who: Who;
  span: 'week' | 'always';
  /** Vrat: the fasting day (Monday = 0), which the household picks. Null for every other way. */
  day: number | null;
  changes: WayChange[];
  /** Meals the user unticked (`day:meal`): left as they were. */
  dropped: string[];
}

/** Money saved, frozen when earned: a dinner cooked at home, or a confirmed order on the cheapest app. */
export interface SavingEntry {
  week_of: string;
  kind: 'dinner' | 'app';
  /** `${week_of}|${mealKey}` for a dinner, `${week_of}|order:${id}` for an order: counted once. */
  key: string;
  dish_id?: string;
  paise: number;
  at: string;
  /** An app saving: the app ordered on, and the one it was compared with. */
  store?: string;
  vs?: string;
}

/** "Every Friday": a dish on that weekday's dinner in every new week, until turned off. */
export interface Repeat {
  id: string;
  dish_id: string;
  who: Who;
  /** Monday = 0. */
  weekday: number;
}

/** "From now on": a way of eating applied to every new plan. */
export interface StandingWay {
  key: WayKey;
  who: Who;
  /** Vrat: the weekday of the fast. */
  day: number | null;
  /** Dishes the user unticked (by dish id, so it carries to new weeks). */
  dropped: string[];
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
  /** Kept after the v2 fields, so a document saved before a field existed serialises in the same key order. */
  setup: SetupStep | null;
  /** v3. Null with no plan; filled in by the store whenever a plan appears without one. */
  baseline: Baseline | null;
  addons: Addon[];
  way: ActiveWay | null;
}

export const DOC_VERSION = 4;

export interface AppDoc {
  v: 4;
  week: WeekDoc;
  never: Record<string, true>;
  /** By dish id. "Loved it" is kept for the planner to use later. */
  ratings: Record<string, Rating>;
  recipes: Record<string, MyRecipe>;
  savings: SavingEntry[];
  repeats: Repeat[];
  ways: StandingWay[];
  /** Has ever had a plan. The first one ever has Sunday down as eating out (plan/start-week.ts). */
  planned: boolean;
}

export const NO_ORDER: Order = { status: 'none', sent: null, bought: {}, missing: [], history: [] };

export function emptyWeek(weekOf: string, setup: SetupStep | null = null): WeekDoc {
  return {
    week_of: weekOf, plan: null, picks: NO_PICKS, store: null, order: NO_ORDER,
    cooked: {}, started: {}, out: {}, asked: {}, rated: {}, soaked: {}, need: null, tonight: null, setup,
    baseline: null, addons: [], way: null,
  };
}

/** A first-time household: setup starts at the plan. */
export const emptyDoc = (weekOf: string): AppDoc => ({ v: 4, week: emptyWeek(weekOf, 'plan'), never: {}, ratings: {}, recipes: {}, savings: [], repeats: [], ways: [], planned: false });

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

/**
 * The document with a new plan. A plan change can add to "never" (Never suggest on /plan), and a meal
 * put back in the plan is no longer eaten out, wherever it was put back.
 */
export function withPlan(doc: AppDoc, plan: PlanState | null): AppDoc {
  const back = (k: string) => {
    const [day, meal] = k.split(':');
    return !!plan && !!plan.week.days[Number(day)]?.meals[meal as Meal['slot']] && !plan.skipped[k as keyof PlanState['skipped']];
  };
  const out = Object.keys(doc.week.out).some(back) ? Object.fromEntries(Object.entries(doc.week.out).filter(([k]) => !back(k))) : doc.week.out;
  return { ...doc, never: plan ? { ...plan.never } : doc.never, planned: doc.planned || plan !== null, week: { ...doc.week, plan, out } };
}

/**
 * With no plan yet, the week about to be planned: this one, or the next when it is the weekend. A new
 * week starts clean, but for the ticks ("Already have it") and the app chosen.
 */
export function startWeekOn(doc: AppDoc, iso: string): AppDoc {
  const w = doc.week;
  if (w.plan || w.week_of === iso) return doc;
  return { ...doc, week: { ...emptyWeek(iso, w.setup), picks: w.picks, store: w.store } };
}

/**
 * A new plan for the week starting `weekOf`, for the household as onboarding describes it now.
 * `household`, when given, says who that is without planning a week (planning is slow on a phone).
 */
export type FreshFor = ((weekOf: string, never?: Record<string, true>) => PlanState) & { household?: () => Household };

const householdFor = (freshFor: FreshFor, weekOf: string) => () => freshFor.household?.() ?? freshFor(weekOf).household;

// ─── Checks ──────────────────────────────────────────────────────────────────────────────────

const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isFlags = (v: unknown): v is Record<string, true> => obj(v) && Object.values(v).every((x) => x === true);
const isCounts = (v: unknown, max = 99): v is Record<string, number> =>
  obj(v) && Object.values(v).every((x) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max);
const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
const RATINGS: readonly string[] = ['love', 'ok', 'never'];
const isRatings = (v: unknown): v is Record<string, Rating> => obj(v) && Object.values(v).every((x) => RATINGS.includes(x as string));

/** A plan is used only if it is for this week, says who it is for, and every dish in it still exists. */
export function validPlan(raw: unknown, weekOf: string): raw is PlanState {
  if (!obj(raw)) return false;
  const r = raw as Partial<PlanState>;
  if (!r.week || r.week.week_of !== weekOf || !Array.isArray(r.week.days) || r.week.days.length !== 7 || !obj(r.household)) return false;
  if (!isFlags(r.picks) || !isFlags(r.skipped) || !isFlags(r.never) || typeof r.spins !== 'number') return false;
  if (r.gone !== undefined && !(obj(r.gone) && Object.values(r.gone).every(obj))) return false;
  return dishesExist(r as PlanState) && (r.gone === undefined || dishesExist(wholeWeek(r as PlanState)));
}

function dishesExist(state: PlanState): boolean {
  if (!src.isUsable(state)) return false;
  return state.week.days.every((d, i) => {
    if (!obj(d) || typeof d.date !== 'string' || !obj(d.meals)) return false;
    const dd = src.dayDishes(state, i);
    return Object.entries(d.meals).every(([slot, m]) => {
      if (!m) return true;
      // The day's main meal (lunch, or dinner when lunch isn't planned) sits in the dal and sabzi places.
      if (slot === dd.main) return dd.dal !== null || dd.sabzi !== null;
      return dd[slot as 'breakfast' | 'snack' | 'dinner'] !== null;
    });
  });
}

export function validPicks(v: unknown): v is Picks {
  if (!obj(v)) return false;
  const p = v as Partial<Picks>;
  return isFlags(p.off) && isCounts(p.qty) && Object.values(p.qty).every((x) => Number.isInteger(x) && x >= 1) &&
    isFlags(p.basics) && typeof p.local === 'boolean' && (p.again === undefined || isFlags(p.again)) &&
    (p.extra === undefined || (isCounts(p.extra) && Object.values(p.extra).every(Number.isInteger)));
}

const isKind = (v: unknown) => v === undefined || v === 'main' || v === 'extra';

function validBaseline(v: unknown): v is Baseline {
  if (!obj(v)) return false;
  const b = v as Partial<Baseline>;
  return isCounts(b.packs, 9999) && obj(b.dishes) && Object.values(b.dishes).every(isStrings);
}

function validConfirmed(v: unknown): v is ConfirmedOrder {
  if (!obj(v)) return false;
  const c = v as Partial<ConfirmedOrder>;
  return typeof c.id === 'string' && (c.kind === 'main' || c.kind === 'extra') && typeof c.store === 'string' && isCounts(c.items, 9999) &&
    typeof c.total_paise === 'number' && typeof c.saving_paise === 'number' && typeof c.at === 'string' &&
    (c.saving_vs === undefined || typeof c.saving_vs === 'string');
}

/** v2 orders have no history: an empty one is added, and nothing else changes. */
function validOrder(v: unknown): v is Order {
  if (!obj(v)) return false;
  const o = v as Partial<Order>;
  if (o.status !== 'none' && o.status !== 'sent' && o.status !== 'bought') return false;
  if (!isCounts(o.bought, 9999) || !isStrings(o.missing)) return false;
  if (o.history !== undefined && !(Array.isArray(o.history) && o.history.every(validConfirmed))) return false;
  if (o.home !== undefined && !isCounts(o.home, 9999)) return false;
  if (o.sent === null) return o.status !== 'sent';
  const s = o.sent as Partial<SentOrder> | undefined;
  return !!s && typeof s.store === 'string' && isCounts(s.items, 9999) && isStrings(s.missing) &&
    typeof s.total_paise === 'number' && typeof s.at === 'string' && isKind(s.kind) &&
    (s.saving_paise === undefined || typeof s.saving_paise === 'number') &&
    (s.saving_vs === undefined || typeof s.saving_vs === 'string') &&
    (s.baseline_before === undefined || s.baseline_before === null || validBaseline(s.baseline_before)) &&
    (s.home === undefined || isCounts(s.home, 9999));
}

function validNeed(v: unknown): v is Need | null {
  if (v === null) return true;
  if (!obj(v)) return false;
  const n = v as Partial<Need>;
  return typeof n.key === 'string' && typeof n.dish_id === 'string' && isStrings(n.ids) && typeof n.cost_paise === 'number';
}

/**
 * A plan saved before plans carried their household (v2 and v3, and v1) was planned for the design's
 * household; it is kept, now said to be for this one, so the week and everything done in it stay.
 */
export function withHousehold<T>(raw: T, household: () => Household): T {
  return obj(raw) && !obj(raw.household) ? { ...raw, household: household() } : raw;
}

function validWeek(v: unknown, weekOf: string): v is WeekDoc {
  if (!obj(v)) return false;
  const w = v as Partial<WeekDoc>;
  if (w.week_of !== weekOf) return false;
  if (w.plan !== null && !validPlan(w.plan, weekOf)) return false;
  const tonight = w.tonight;
  return validPicks(w.picks) && (w.store === null || typeof w.store === 'string') && validOrder(w.order) &&
    isFlags(w.cooked) && isFlags(w.started) && isFlags(w.out) && isFlags(w.asked) && isRatings(w.rated) && isFlags(w.soaked) &&
    validNeed(w.need) && SETUP_STEPS.includes(setupOf(w)) &&
    (w.baseline === undefined || w.baseline === null || validBaseline(w.baseline)) &&
    (tonight === null || (obj(tonight) && Number.isInteger(tonight.day) && typeof tonight.dish_id === 'string' && !!src.dish(tonight.dish_id)));
}

/** Recipes kept: the well-formed ones, for dishes that still exist. A bad entry is dropped, not the rest. */
function cleanRecipes(v: unknown): Record<string, MyRecipe> {
  if (!obj(v)) return {};
  return Object.fromEntries(Object.entries(v).filter(([id, r]) => isRecipe(r, id) && !!src.dish(id))) as Record<string, MyRecipe>;
}

const WAY_KEYS: readonly string[] = ['protein', 'light', 'sugar', 'jain', 'vrat', 'gluten'];
const isWho = (v: unknown) => v === 'all' || v === 'me';

/** The v3 parts of a week. A bad entry is dropped, never the rest of the week. */
function cleanAddons(v: unknown): Addon[] {
  if (!Array.isArray(v)) return [];
  return v.filter((a): a is Addon => obj(a) && typeof a.key === 'string' && typeof a.dish_id === 'string' && !!src.dish(a.dish_id) &&
    (a.by === 'want' || WAY_KEYS.includes(a.by as string)) && (a.note === undefined || typeof a.note === 'string'));
}

const MEALS: readonly string[] = ['breakfast', 'lunch', 'snack', 'dinner'];
/** A core Meal, checked as far as the plan needs: its shape and the ids it names. */
function isMeal(v: unknown): v is Meal {
  if (!obj(v) || !MEALS.includes(v.slot as string)) return false;
  if (v.shape === 'leftovers') return true;
  if (v.shape === 'standalone') return typeof v.dish_id === 'string';
  if (v.shape === 'plate') return typeof v.dish_id === 'string' && typeof v.base_id === 'string';
  if (v.shape === 'thali') return typeof v.dal_id === 'string' && typeof v.sabzi_id === 'string' && typeof v.base_id === 'string';
  return false;
}

function cleanWay(v: unknown): ActiveWay | null {
  if (!obj(v) || !WAY_KEYS.includes(v.key as string) || !isWho(v.who) || (v.span !== 'week' && v.span !== 'always')) return null;
  const changes = Array.isArray(v.changes) ? v.changes.filter((c): c is WayChange => obj(c) && Number.isInteger(c.day) &&
    MEALS.includes(c.meal as string) && isMeal(c.before) && isMeal(c.after)) : [];
  const day = Number.isInteger(v.day) && (v.day as number) >= 0 && (v.day as number) <= 6 ? (v.day as number) : null;
  return { key: v.key as WayKey, who: v.who as Who, span: v.span, day, changes, dropped: isStrings(v.dropped) ? v.dropped : [] };
}

function cleanSavings(v: unknown): SavingEntry[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  return v.filter((e): e is SavingEntry => {
    if (!obj(e) || typeof e.week_of !== 'string' || (e.kind !== 'dinner' && e.kind !== 'app') || typeof e.key !== 'string' ||
      typeof e.paise !== 'number' || !Number.isFinite(e.paise) || e.paise < 0 || typeof e.at !== 'string') return false;
    if (seen.has(e.key)) return false; // counted once
    seen.add(e.key);
    return true;
  });
}

function cleanRepeats(v: unknown): Repeat[] {
  if (!Array.isArray(v)) return [];
  return v.filter((r): r is Repeat => obj(r) && typeof r.id === 'string' && typeof r.dish_id === 'string' && !!src.dish(r.dish_id) &&
    isWho(r.who) && Number.isInteger(r.weekday) && (r.weekday as number) >= 0 && (r.weekday as number) <= 6);
}

function cleanWays(v: unknown): StandingWay[] {
  if (!Array.isArray(v)) return [];
  return v.filter((w): w is StandingWay => obj(w) && WAY_KEYS.includes(w.key as string) && isWho(w.who) && isStrings(w.dropped))
    .map((w) => ({ key: w.key, who: w.who, day: Number.isInteger(w.day) ? w.day : null, dropped: w.dropped }));
}

/** A week as saved (v2 or v3) with every v3 field present. Key order: the v2 fields, then the v3 ones. */
function upgradeWeek(w: WeekDoc): WeekDoc {
  const raw = w as Partial<WeekDoc>;
  const order = { ...raw.order!, history: raw.order!.history ?? [] };
  return {
    ...w,
    order,
    setup: setupOf(w),
    baseline: raw.baseline && validBaseline(raw.baseline) ? raw.baseline : null,
    addons: cleanAddons(raw.addons),
    way: cleanWay(raw.way),
  };
}

// ─── Reading a saved document ────────────────────────────────────────────────────────────────

export type ParseResult =
  | { kind: 'ok'; doc: AppDoc }
  /**
   * Valid, but saved in an earlier week: rolled over to this one. `replaced`: saved this week, but its
   * plan no longer checks out (a dish gone), so the week started again; the store keeps the old text.
   */
  | { kind: 'rolled'; doc: AppDoc; replaced?: true }
  /** An older document (v2, v3), read into v4 with nothing lost. The store keeps a copy of the old one until v4 reads back. */
  | { kind: 'upgraded'; doc: AppDoc }
  | { kind: 'bad' };

/**
 * For a short while a week began on the day someone signed up. One saved then is laid onto the Monday
 * week it began in: its days up to Sunday, with what was done on them.
 */
function onMonday(w: Partial<WeekDoc>, weekOf: string): Partial<WeekDoc> {
  const by = typeof w.week_of === 'string' ? (Date.parse(w.week_of) - Date.parse(weekOf)) / 86_400_000 : 0;
  const plan = w.plan;
  if (!Number.isInteger(by) || by < 1 || by > 6 || !obj(plan) || !Array.isArray(plan.week?.days)) return w;
  const move = <T,>(o: unknown): Record<string, T> =>
    Object.fromEntries((obj(o) ? Object.entries(o) : []).flatMap(([k, v]) => {
      const [d, slot] = k.split(':');
      return Number(d) + by < 7 ? [[`${Number(d) + by}:${slot}`, v as T]] : [];
    }));
  const days = Array.from({ length: 7 }, (_, i) => (i < by ? { date: addDays(weekOf, i), meals: {} } : plan.week.days[i - by]!));
  return {
    ...w, week_of: weekOf, plan: { ...plan, week: { ...plan.week, week_of: weekOf, days }, picks: move(plan.picks), skipped: move(plan.skipped) },
    cooked: move(w.cooked), started: move(w.started), out: move(w.out), rated: move(w.rated), need: null, tonight: null, baseline: null, addons: [], way: null,
  };
}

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
  if (!obj(raw) || (raw.v !== 2 && raw.v !== 3 && raw.v !== 4) || !isFlags(raw.never) || !isRatings(raw.ratings) || !obj(raw.week)) return { kind: 'bad' };
  const old = raw.v !== DOC_VERSION;
  // Same key order as emptyDoc, so a document read back serialises exactly as it was written.
  const make = (week: WeekDoc): AppDoc => ({
    v: 4, week, never: raw.never as Record<string, true>, ratings: raw.ratings as Record<string, Rating>, recipes: cleanRecipes(raw.recipes),
    savings: cleanSavings(raw.savings), repeats: cleanRepeats(raw.repeats), ways: cleanWays(raw.ways),
    planned: raw.planned === true || !!saved.plan || setupOf(saved) !== 'plan',
  });
  const saved = onMonday(raw.week as Partial<WeekDoc>, weekOf);
  // Only an older document's plan can lack a household; planning one to borrow it from happens only then.
  const week: Partial<WeekDoc> = old && saved.plan ? { ...saved, plan: withHousehold(saved.plan, householdFor(freshFor, weekOf)) } : saved;
  if (week.week_of !== weekOf) {
    const prevWeek = typeof week.week_of === 'string' ? week.week_of : '';
    return { kind: 'rolled', doc: rollover(make(emptyWeek(prevWeek)), weekOf, freshFor, prevWeek, week.plan != null) };
  }
  // A week that no longer checks out gets a fresh plan. It had a saved plan, so setup counts as done.
  if (!validWeek(week, weekOf)) return { kind: 'rolled', replaced: true, doc: make({ ...emptyWeek(weekOf, 'done'), plan: freshPlan(weekOf, freshFor, raw.never as Record<string, true>) }) };
  return { kind: old ? 'upgraded' : 'ok', doc: make(upgradeWeek(week as WeekDoc)) };
}

/**
 * A fresh week's plan without this household's "never" dishes. The planner leaves them out; any it
 * still had to use (nothing else fitted) is swapped for its best-fit alternative.
 */
export function freshPlan(weekOf: string, freshFor: FreshFor, never: Record<string, true>): PlanState {
  let p: PlanState = { ...freshFor(weekOf, never), never };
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
 * A new week, from Monday. Straight after last week the new week is planned, as Sunday's preview
 * promised, and setup starts again at that plan. After a break there is no plan and setup isn't
 * started: Today offers to plan the days left (plan/start-week.ts).
 */
export function rollover(doc: AppDoc, weekOf: string, freshFor: FreshFor, prevWeekOf: string, hadPlan: boolean): AppDoc {
  const consecutive = hadPlan && addDays(prevWeekOf, 7) === weekOf;
  const next: AppDoc = { ...doc, week: { ...emptyWeek(weekOf, consecutive ? 'plan' : null), plan: consecutive ? freshPlan(weekOf, freshFor, doc.never) : null } };
  return consecutive ? standing.apply(next) : next;
}

/**
 * Repeats ("Every Friday") and ways of eating "from now on", put on a newly planned week. Set by
 * wants/apply.ts at load (it needs the dish catalogue); identity until then, so doc.ts stays light.
 */
export const standing: { apply: (doc: AppDoc) => AppDoc } = { apply: (d) => d };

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
 * v1 → v4. The v1 plan (the design's mock week dated 28 Dec 2026, or the real planner's week before the
 * one store) becomes THIS week, with its swaps,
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
    // Saved by the plan screen before the one store: the design week (no household), or a real plan (with one).
    const rebased = r && obj(r.week) && Array.isArray(r.week.days) ? withHousehold(rebaseWeek(r as PlanState, weekOf), householdFor(freshFor, weekOf)) : null;
    if (rebased && validPlan(rebased, weekOf)) {
      doc.never = { ...rebased.never };
      doc.week.plan = rebased;
    } else {
      doc.week.plan = freshPlan(weekOf, freshFor, r && isFlags(r.never) ? r.never : {});
      doc.never = { ...doc.week.plan.never };
    }
    // A household that had saved a plan has finished setup.
    doc.week.setup = 'done';
    doc.planned = true;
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

/**
 * What Today shows, from the shared plan, the time and this week's marks. Pure: no React, no storage.
 */
import { mealBaseId, type MealSlot } from '@mealapp/core';
import { MEAL_TIMES } from '@/clock/meal-times';
import { ht, itemsText } from '@/i18n/home';
import { WEEKDAYS_EN } from '@/i18n/plan';
import { MOCK_COSTS } from '@/plan/mock-data';
import { skipKey } from '@/plan/keys';
import { planSource as src } from '@/plan/source';
import type { DayDishes, PlanDish, PlanState } from '@/plan/types';
import { lunchMinutes, soakFor } from '@/plan/view';
import type { MealKey, Order, WeekDoc } from '@/store/doc';
import { ingredientName, isBasic, keeps, spoils } from './dishes';

export type MainSlot = 'breakfast' | 'lunch' | 'dinner';
export const MAIN_SLOTS: readonly MainSlot[] = ['breakfast', 'lunch', 'dinner'];
const ALL_SLOTS: readonly MealSlot[] = ['breakfast', 'lunch', 'snack', 'dinner'];
export const mealKey = (day: number, slot: MealSlot): MealKey => `${day}:${slot}`;

const UNTIL: Record<MainSlot, number> = { breakfast: MEAL_TIMES.breakfast_until, lunch: MEAL_TIMES.lunch_until, dinner: MEAL_TIMES.dinner_until };
export const slotPassed = (slot: MealSlot, minutes: number): boolean => minutes >= (slot === 'snack' ? MEAL_TIMES.dinner_until : UNTIL[slot]);

export type Marks = Pick<WeekDoc, 'cooked' | 'out' | 'started' | 'asked' | 'rated' | 'soaked'>;

export const hasMeal = (p: PlanState, day: number, slot: MealSlot): boolean => !!p.week.days[day]?.meals[slot];
const isLeftovers = (p: PlanState, day: number) => p.week.days[day]?.meals.dinner?.shape === 'leftovers';

export type Next =
  | { kind: 'meal'; slot: MainSlot }
  | { kind: 'out'; slot: MainSlot }
  | { kind: 'rate' }
  | { kind: 'done' };

/**
 * The meal card: breakfast until 11:00, lunch until 16:00, dinner until 21:30 (MEAL_TIMES), skipping
 * meals already cooked, not planned or not being cooked. A meal eaten out shows "Enjoy eating out"
 * until its time is up. After dinner (or at 21:30): "How was the …?", unless dinner wasn't cooked here.
 */
export function nextMeal(p: PlanState, day: number, minutes: number, m: Pick<Marks, 'cooked' | 'out'>): Next {
  for (const slot of MAIN_SLOTS) {
    if (slotPassed(slot, minutes) || !hasMeal(p, day, slot)) continue;
    const k = mealKey(day, slot);
    if (m.out[k]) return { kind: 'out', slot };
    if (p.skipped[skipKey(day, slot)] || m.cooked[k]) continue;
    return { kind: 'meal', slot };
  }
  const k = mealKey(day, 'dinner');
  if (hasMeal(p, day, 'dinner') && !isLeftovers(p, day) && !p.skipped[skipKey(day, 'dinner')] && !m.out[k]) return { kind: 'rate' };
  return { kind: 'done' };
}

export function hello(next: Next, name: string): string {
  if (next.kind === 'rate' || next.kind === 'done') return ht('hello.night', { name });
  return ht(next.slot === 'breakfast' ? 'hello.breakfast' : next.slot === 'lunch' ? 'hello.lunch' : 'hello.dinner', { name });
}

// ─── One meal, as the card shows it ─────────────────────────────────────────────────────────────

export interface MealView {
  slot: MealSlot;
  name: string;
  meta: string;
  dishes: DayDishes;
  /** Dishes cooked at this sitting (a carried-forward dinner and the leftovers night have none). */
  cooked: PlanDish[];
  /** What a rating or a recipe is about: the lunch sabzi (else the dal), or the one dish. */
  main: PlanDish | null;
  /** What it is eaten on (rice, phulka, puri …), made fresh; null for a dish on its own. */
  base_id: string | null;
  carry: boolean;
  leftovers: boolean;
  minutes: number;
}

const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const sidesOf = (d: DayDishes) => `${d.base?.name ?? 'phulka'}, ${d.dal?.has_curd || d.sabzi?.has_curd ? 'papad' : 'dahi'} and salad`;

export function mealView(p: PlanState, day: number, slot: MealSlot): MealView | null {
  if (!hasMeal(p, day, slot)) return null;
  const d = src.dayDishes(p, day);
  const base = { slot, dishes: d, carry: false, leftovers: false, base_id: mealBaseId(p.week.days[day]!.meals[slot]!) ?? null };
  // The day's main meal: lunch, or dinner when lunch isn't planned. Its dishes sit in the dal and sabzi places.
  if (slot === d.main) {
    if (!d.dal && !d.sabzi) return null;
    const mins = lunchMinutes(d);
    const name = d.dal && d.sabzi ? ht('meal.and', { a: d.dal.name, b: lower(d.sabzi.name) }) : (d.dal ?? d.sabzi)!.name;
    return { ...base, name, meta: ht('meal.with', { mins, side: sidesOf(d) }), cooked: [d.dal, d.sabzi].filter((x): x is PlanDish => !!x), main: d.sabzi ?? d.dal, minutes: mins };
  }
  if (slot === 'lunch') return null; // planned lunch is always the main meal
  const dish = d[slot];
  if (!dish) return null;
  if (slot === 'dinner' && isLeftovers(p, day)) {
    return { ...base, name: dish.name, meta: ht('meal.with', { mins: dish.prep_mins, side: ht('meal.leftovers_side') }), cooked: [], main: null, leftovers: true, minutes: dish.prep_mins };
  }
  if (slot === 'dinner' && d.carry) {
    const mins = MOCK_COSTS.carry_mins;
    return { ...base, name: dish.name, meta: ht('meal.with', { mins, side: 'hot phulka' }), cooked: [], main: dish, carry: true, minutes: mins };
  }
  const meta = dish.side ? ht('meal.with', { mins: dish.prep_mins, side: dish.side.name }) : ht('meal.mins', { mins: dish.prep_mins });
  return { ...base, name: dish.name, meta, cooked: [dish], main: dish, minutes: dish.prep_mins };
}

/** The dishes whose recipe the Recipe button can open for this meal (a thali has two). */
export const recipeDishes = (v: MealView): PlanDish[] => (v.carry && v.main ? [v.main] : v.cooked);

// ─── The small tiles under the card ─────────────────────────────────────────────────────────────

export interface Tile {
  slot: MealSlot;
  label: string;
  name: string;
  view: MealView | null;
  faded: boolean;
}

/** Today's other meals. Meals already past are faded. */
export function restTiles(p: PlanState, day: number, shown: MealSlot | null, now: MealSlot | 'night', m: Pick<Marks, 'out'>): Tile[] {
  const at = now === 'night' ? 4 : ALL_SLOTS.indexOf(now);
  return ALL_SLOTS.filter((s) => s !== shown && hasMeal(p, day, s)).map((s) => {
    const v = mealView(p, day, s);
    const out = m.out[mealKey(day, s)] === true;
    const skipped = p.skipped[skipKey(day, s)] === true;
    const lunchName = v && s === 'lunch' && v.dishes.dal && v.dishes.sabzi ? `${v.dishes.dal.name}, ${lower(v.dishes.sabzi.name)}` : v?.name ?? '';
    return {
      slot: s,
      label: ht(`slot.${s}` as const),
      name: out ? ht('tile.out') : skipped ? ht('tile.skipped') : lunchName,
      view: out || skipped ? null : v,
      faded: ALL_SLOTS.indexOf(s) < at,
    };
  });
}

/** For the "Your week" card: tomorrow's main food, short ("rava upma" at night, else the lunch dishes). */
export function tomorrowShort(p: PlanState, day: number, night: boolean): string | null {
  const t = day + 1;
  if (t >= p.week.days.length) return null;
  const d = src.dayDishes(p, t);
  const breakfast = d.breakfast && !p.skipped[skipKey(t, 'breakfast')] ? lower(d.breakfast.name) : null;
  if (night && breakfast) return breakfast;
  if (!(d.dal || d.sabzi) || p.skipped[skipKey(t, 'lunch')]) return breakfast;
  return [d.dal?.name, d.sabzi?.name].filter((x): x is string => !!x).map(lower).join(' and ');
}

/** The two cards at the bottom of home. `toGet`: items still to buy (or that a new pick needs). */
export function doorsText(p: PlanState, day: number, night: boolean, toGet: number, needs: number, bought = false): { week: string; shop: string } {
  const food = tomorrowShort(p, day, night);
  const n = needs || toGet;
  return {
    week: food ? ht('doors.tomorrow', { food }) : ht('doors.see'),
    // After the main order, what's left is new: "3 new items to get".
    shop: !n ? ht('doors.all_bought') : bought && !needs ? ht(n === 1 ? 'doors.new_one' : 'doors.new_other', { n }) : ht('doors.to_get', { n: itemsText(n) }),
  };
}

// ─── Tasks: at most one, by priority ────────────────────────────────────────────────────────────

export type Task =
  | { type: 'asked' }
  | { type: 'missing'; id: string; slot: MainSlot }
  | { type: 'missed'; canMove: boolean; item: string }
  | { type: 'need'; ids: string[]; slot: MainSlot; bought: boolean }
  | { type: 'soak'; what: string; meals: string }
  | { type: 'order'; count: number }
  | { type: 'extra'; count: number };

export interface TaskFacts {
  status: Order['status'];
  missing: { id: string; slot: MainSlot } | null;
  missed: { canMove: boolean; item: string } | null;
  need: { ids: string[]; slot: MainSlot; bought: boolean } | null;
  soak: { what: string; meals: string } | null;
  /** Items still to buy this week. */
  toOrder: number;
}

/**
 * Order went through? → out of stock → skipped meal → items for this meal → soak → not ordered →
 * new items to buy (after the main order, from changes to the week). One card at most: today's
 * items come first, "new items to buy" only once those are dealt with.
 */
export function pickTask(f: TaskFacts): Task | null {
  if (f.status === 'sent') return { type: 'asked' };
  if (f.missing) return { type: 'missing', ...f.missing };
  if (f.missed) return { type: 'missed', ...f.missed };
  if (f.need && f.need.ids.length > 0) return { type: 'need', ...f.need };
  if (f.soak) return { type: 'soak', ...f.soak };
  if (f.status === 'none' && f.toOrder > 0) return { type: 'order', count: f.toOrder };
  if (f.status === 'bought' && f.toOrder > 0) return { type: 'extra', count: f.toOrder };
  return null;
}

/** Meals still to come today (not past, not skipped, not cooked), in order. */
export function upcoming(p: PlanState, day: number, minutes: number, m: Pick<Marks, 'cooked' | 'out'>): MainSlot[] {
  return MAIN_SLOTS.filter((s) => !slotPassed(s, minutes) && hasMeal(p, day, s) && !p.skipped[skipKey(day, s)] && !m.cooked[mealKey(day, s)] && !m.out[mealKey(day, s)]);
}

/** Something the last order lacked that a meal still to come today needs (and hasn't been bought since). */
export function missingFact(o: Order, p: PlanState, day: number, slots: readonly MainSlot[], ingredientsOf: (slot: MainSlot) => string[]): TaskFacts['missing'] {
  for (const slot of slots) {
    const ids = new Set(ingredientsOf(slot));
    const id = o.missing.find((x) => ids.has(x) && !(o.bought[x] > 0) && !isBasic(x));
    if (id) return { id, slot };
  }
  return null;
}

/**
 * "Did you skip lunch?": once lunch time is over, at most once a day, only if Start cooking was never
 * tapped, lunch wasn't marked cooked, skipped or eaten out, and it uses something that spoils.
 */
export function missedFact(p: PlanState, day: number, minutes: number, iso: string, m: Marks, lunchIngredients: readonly string[], canMove: boolean): TaskFacts['missed'] {
  const k = mealKey(day, 'lunch');
  if (!slotPassed('lunch', minutes) || !hasMeal(p, day, 'lunch') || m.asked[iso]) return null;
  if (p.skipped[skipKey(day, 'lunch')] || m.cooked[k] || m.started[k] || m.out[k]) return null;
  const perishable = lunchIngredients.find((id) => spoils(id) && !isBasic(id));
  return perishable ? { canMove, item: ingredientName(perishable) } : null;
}

export function soakFact(p: PlanState, day: number, iso: string, m: Pick<Marks, 'soaked'>): { what: string; meals: string } | null {
  return m.soaked[iso] ? null : soakFor(p, day);
}

// ─── What happens to food that spoils ──────────────────────────────────────────────────────────

const joinAnd = (xs: readonly string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** Dishes cooked fresh at a meal (a carried-forward dinner adds nothing new). */
function freshDishes(p: PlanState, day: number, slot: MealSlot): PlanDish[] {
  const v = mealView(p, day, slot);
  return v ? v.cooked : [];
}

/**
 * When a meal is dropped (eaten out, or swapped for something else): what keeps, and what spoils,
 * and whether a later meal this week uses it anyway. Honest: it never re-plans by itself.
 */
export function keepNote(p: PlanState, day: number, slot: MainSlot, ingredientsOf: (dishId: string) => string[]): string {
  const v = mealView(p, day, slot);
  if (v?.carry && v.main) return ht('keep.carry', { dish: v.main.name });
  const ids = [...new Set(freshDishes(p, day, slot).flatMap((d) => ingredientsOf(d.id)))].filter((id) => !isBasic(id));
  const perishable = ids.filter(spoils);
  if (perishable.length === 0) {
    const keepers = ids.filter(keeps).slice(0, 2).map(ingredientName);
    if (!keepers.length) return ht('keep.nothing');
    const items = joinAnd(keepers);
    return ht('keep.none', { items: items.charAt(0).toUpperCase() + items.slice(1) });
  }
  // Later meals this week that use the same things.
  const order = ALL_SLOTS.indexOf(slot);
  const later: { day: number; slot: MealSlot; dish: PlanDish; ids: Set<string> }[] = [];
  for (let d = day; d < p.week.days.length; d++) {
    for (const s of ALL_SLOTS) {
      if (d === day && ALL_SLOTS.indexOf(s) <= order) continue;
      if (p.skipped[skipKey(d, s)]) continue;
      for (const dish of freshDishes(p, d, s)) later.push({ day: d, slot: s, dish, ids: new Set(ingredientsOf(dish.id)) });
    }
  }
  const unused = perishable.filter((id) => !later.some((l) => l.ids.has(id)));
  if (unused.length === 0) {
    const first = later.find((l) => perishable.some((id) => l.ids.has(id)))!;
    const items = joinAnd(perishable.slice(0, 2).map(ingredientName));
    const s = perishable.length > 1 ? '' : 'es';
    if (first.day === day + 1) return ht('keep.used_tomorrow', { items, s, dish: lower(first.dish.name) });
    if (first.day === day) return ht('keep.used', { items, s, dish: lower(first.dish.name), day: 'today' }).replace(' on today', ' later today');
    return ht('keep.used', { items, s, dish: lower(first.dish.name), day: WEEKDAYS_EN[(new Date(`${p.week.days[first.day]!.date}T00:00:00Z`).getUTCDay() + 6) % 7]! });
  }
  const names = unused.slice(0, 3).map(ingredientName);
  return ht('keep.spoils', { items: joinAnd(names), them: names.length > 1 ? 'them' : 'it' });
}

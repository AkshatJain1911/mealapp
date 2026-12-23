/**
 * What the screen shows, derived from plan state. Pure: no React, no storage. Copy goes through pt().
 */
import { formatPaise, t } from '@/i18n';
import { MONTHS_SHORT, WEEKDAYS_EN, WEEKDAYS_SHORT, pt, type PlanKey } from '@/i18n/plan';
import { scaleLine, stepHasAmount } from '@/recipes/scale';
import type { MyRecipe } from '@/recipes/types';
import type { Addon } from '@/store/doc';
import { mealOf, pickKey, skipKey } from './keys';
import { planSource as src } from './source';
import type { Alternative, CookAddon, CookDay, CookExtras, DayDishes, MealSlot, PlanBase, PlanDish, PlanHousehold, PlanState, SwapSlot } from './types';

export const DAY_COLORS = ['#B8E0A8', '#C5D9F2', '#FAD2BC', '#DCD2F0', '#F6E2A0', '#B8E0A8', '#C5D9F2'] as const;

const joinAnd = (xs: readonly string[]) =>
  xs.length < 2 ? xs[0] ?? '' : pt('list.and', { list: xs.slice(0, -1).join(', '), last: xs[xs.length - 1]! });
const low = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);
/** Monday = 0. */
const weekdayIndex = (iso: string) => (utc(iso).getUTCDay() + 6) % 7;

export const isSkipped = (s: PlanState, day: number, meal: MealSlot) => s.skipped[skipKey(day, meal)] === true;

export interface DayInfo {
  full: string;
  short: string;
  date: number;
  theme: string | null;
  color: string;
}

export function dayInfo(s: PlanState, day: number): DayInfo {
  const d = s.week.days[day]!;
  const w = weekdayIndex(d.date);
  return {
    full: WEEKDAYS_EN[w]!,
    short: WEEKDAYS_SHORT[w]!,
    date: utc(d.date).getUTCDate(),
    theme: d.theme && dayDishes(s, day).themed ? pt(`theme.${d.theme}` as PlanKey) : null,
    color: DAY_COLORS[day % 7]!,
  };
}

export function subtitle(s: PlanState, h: PlanHousehold): string {
  const fmt = (iso: string) => `${utc(iso).getUTCDate()} ${MONTHS_SHORT[utc(iso).getUTCMonth()]}`;
  const days = s.week.days;
  return pt('subtitle', {
    from: fmt(days[0]!.date),
    to: fmt(days[days.length - 1]!.date),
    // TODO(i18n): the plan screen is English for now, so "3 people" is too.
    people: t(h.members.length === 1 ? 'people.one' : 'people.other', { n: h.members.length }),
    diet: pt(`diet.${h.diet}` as PlanKey),
  });
}

export const dayDishes = (s: PlanState, day: number): DayDishes => src.dayDishes(s, day);

export function lunchMinutes(d: DayDishes): number {
  return (d.dal?.prep_mins ?? 0) + (d.sabzi?.prep_mins ?? 0) + (d.base?.prep_mins ?? 0);
}

/** Cooking minutes for the day: every meal being cooked (estimated times). */
export function dayMinutes(s: PlanState, day: number): number {
  const d = dayDishes(s, day);
  let mins = 0;
  if (!isSkipped(s, day, 'breakfast') && d.breakfast) mins += d.breakfast.prep_mins;
  if (!isSkipped(s, day, d.main) && (d.dal || d.sabzi)) mins += lunchMinutes(d);
  if (!isSkipped(s, day, 'snack') && d.snack) mins += d.snack.prep_mins;
  if (!isSkipped(s, day, 'dinner') && d.dinner) mins += src.currentDish(s, day, 'dinner')?.prep_mins ?? 0;
  return mins;
}

export function dayMeta(s: PlanState, day: number): string {
  const info = dayInfo(s, day);
  const mins = dayMinutes(s, day);
  return info.theme ? pt('day.meta', { theme: info.theme, mins }) : pt('day.meta.plain', { mins });
}

export interface RowModel {
  /** data-focus key: focus returns here when a sheet closes. */
  focusKey: string;
  label: string;
  name: string;
  meta: string;
  plate: { dish: PlanDish; carry: boolean } | null;
  /** The meal opened up like the lunch card. null when it is skipped: a tap adds it back instead. */
  card: { label: string; detail: string; base: PlanBase | null } | null;
  action: { type: 'swap'; slot: SwapSlot } | { type: 'restore'; meal: MealSlot };
}

const SLOT_LABEL: Record<MealSlot, PlanKey> = {
  breakfast: 'slot.breakfast', lunch: 'slot.lunch', snack: 'slot.snack', dinner: 'slot.dinner',
};

const skippedRow = (day: number, meal: MealSlot): RowModel => ({
  focusKey: `${day}:${meal}`,
  label: pt(SLOT_LABEL[meal]),
  name: pt('row.skipped'),
  meta: pt('row.add_back'),
  plate: null,
  card: null,
  action: { type: 'restore', meal },
});

const capital = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/** Why this dish, in a word or two, or ''. */
const tagOf = (d: PlanDish): string =>
  d.in_season ? pt('swap.tag.season') : d.protein ? pt('swap.tag.protein') : d.light ? pt('swap.tag.light') : '';

function dishRow(s: PlanState, day: number, slot: 'breakfast' | 'snack' | 'dinner'): RowModel | null {
  if (isSkipped(s, day, slot)) return skippedRow(day, slot);
  const d = dayDishes(s, day);
  const dish = d[slot];
  if (!dish) return null;
  const base = { focusKey: `${day}:${slot}`, label: pt(SLOT_LABEL[slot]), action: { type: 'swap' as const, slot } };
  if (slot === 'dinner' && d.carry) {
    const meta = pt(isSkipped(s, day, 'lunch') ? 'row.cooked_fresh' : 'row.from_lunch', { base: d.dinner_base?.name ?? '' });
    const mins = src.currentDish(s, day, 'dinner')?.prep_mins ?? 0;
    return {
      ...base,
      name: dish.name,
      meta,
      card: { label: pt('lunch.label', { meal: base.label, mins }), detail: meta, base: d.dinner_base },
      plate: { dish, carry: d.dinner_base?.rice !== true },
    };
  }
  if (dish.prep_mins === 0) {
    const meta = pt('row.leftovers');
    return { ...base, name: dish.name, meta, card: { label: base.label, detail: meta, base: null }, plate: { dish, carry: false } };
  }
  const mins = pt('row.mins', { mins: dish.prep_mins });
  const meta = dish.side ? pt('row.with', { meta: mins, side: dish.side.name }) : mins;
  const card = {
    label: pt('lunch.label', { meal: base.label, mins: dish.prep_mins }),
    detail: dish.side ? pt('lunch.sides', { sides: dish.side.name }) : capital(tagOf(dish)),
    base: slot === 'dinner' ? d.dinner_base : null,
  };
  return { ...base, name: dish.name, meta: s.picks[pickKey(day, slot)] ? pt('row.pick', { meta }) : meta, card, plate: { dish, carry: false } };
}

export function mealRows(s: PlanState, day: number): { before: RowModel[]; after: RowModel[] } {
  const d = dayDishes(s, day);
  const main = isSkipped(s, day, d.main) && (d.dal || d.sabzi) ? skippedRow(day, d.main) : null;
  const breakfast = dishRow(s, day, 'breakfast');
  const snack = dishRow(s, day, 'snack');
  // The main meal's card sits between the two lists: after the snack when it is dinner.
  const [before, after] = d.main === 'dinner' && (d.dal || d.sabzi)
    ? [[breakfast, snack, main], []]
    : [[breakfast, main], [snack, dishRow(s, day, 'dinner')]];
  const keep = (r: RowModel | null): r is RowModel => r !== null;
  return { before: before.filter(keep), after: after.filter(keep) };
}

export interface LunchModel {
  label: string;
  /** The same meal as a closed row. */
  row: { label: string; name: string; meta: string };
  items: { slot: 'dal' | 'sabzi'; dish: PlanDish }[];
  sides: string;
  dishes: DayDishes;
}

/** The main meal's card (lunch, or dinner when lunch isn't planned), or null when it is skipped or there is none. */
export function lunchModel(s: PlanState, day: number): LunchModel | null {
  const d = dayDishes(s, day);
  if (isSkipped(s, day, d.main) || (!d.dal && !d.sabzi)) return null;
  const items: LunchModel['items'] = [];
  if (d.dal) items.push({ slot: 'dal', dish: d.dal });
  if (d.sabzi) items.push({ slot: 'sabzi', dish: d.sabzi });
  const sides = joinAnd([d.base?.name, ...d.sides.map((x) => x.name)].filter((x): x is string => !!x));
  const mins = pt('row.mins', { mins: lunchMinutes(d) });
  return {
    label: pt('lunch.label', { meal: pt(SLOT_LABEL[d.main]), mins: lunchMinutes(d) }),
    row: {
      label: pt(SLOT_LABEL[d.main]),
      name: joinAnd(items.map((i, k) => (k ? low(i.dish.name) : i.dish.name))),
      meta: sides ? pt('row.with', { meta: mins, side: sides }) : mins,
    },
    items, sides: sides && pt('lunch.sides', { sides }), dishes: d,
  };
}

/** The day's headline: its main meal, or breakfast or the snack for a household that plans neither lunch nor dinner. */
export function lunchText(s: PlanState, day: number): string {
  if (Object.keys(s.week.days[day]?.meals ?? {}).length === 0) return pt('week.unplanned');
  const d = dayDishes(s, day);
  if (!d.dal && !d.sabzi) return (d.breakfast ?? d.snack)?.name ?? '';
  if (isSkipped(s, day, d.main)) return pt(d.main === 'lunch' ? 'week.lunch_out' : 'week.dinner_out');
  const parts = [d.dal?.name, d.sabzi?.name, d.base?.name].filter((x): x is string => !!x);
  return parts.map((t, k) => (k ? low(t) : t)).join(', ');
}

export function dinnerText(s: PlanState, day: number): string {
  const d = dayDishes(s, day);
  if (!d.dinner) return '';
  if (isSkipped(s, day, 'dinner')) return pt('week.dinner_out');
  return d.carry ? pt('week.dinner_carry', { dish: low(d.dinner.name), base: d.dinner_base?.name ?? '' }) : pt('week.dinner', { dish: low(d.dinner.name) });
}

/** What the week view draws for a day: the main meal, or the only thing planned. */
export function weekPlate(s: PlanState, day: number): Pick<DayDishes, 'dal' | 'sabzi' | 'base'> {
  const d = dayDishes(s, day);
  return d.dal || d.sabzi ? d : { dal: null, sabzi: d.breakfast ?? d.snack, base: null };
}

/** The two dots under a date: the lunch dishes, or the lunch dish and the dinner. */
export function stripDots(s: PlanState, day: number): [string, string] {
  const d = dayDishes(s, day);
  const first = d.dal ?? d.sabzi ?? d.breakfast ?? d.snack;
  const second = d.dal && d.sabzi ? d.sabzi : d.dinner ?? d.snack;
  return [first?.color ?? 'transparent', second?.color ?? 'transparent'];
}

/** What to soak tonight and the meals it's for ("the rajma", "lunch"), or null. Skipped meals don't count. */
export function soakFor(s: PlanState, day: number): { what: string; meals: string } | null {
  const soak = src.soakTonight(s, day);
  return soak && {
    what: joinAnd(soak.what.map((x) => pt('soak.the', { what: x }))),
    meals: joinAnd(soak.meals.map((m) => pt(`meal.${m}` as PlanKey))),
  };
}

// ─── Swap sheet ───────────────────────────────────────────────────────────────────────────────

export type Filter = 'all' | 'quick' | 'light' | 'protein' | 'cheap';
export const FILTERS: readonly Filter[] = ['all', 'quick', 'light', 'protein', 'cheap'];

/**
 * After buying, what each alternative would add to the shopping (dish id → items and cost). Then
 * "Cheaper" becomes "Nothing to buy", and dishes needing nothing come first.
 */
export type BuyNeeds = ReadonlyMap<string, { items: readonly { name: string }[]; cost_paise: number }>;
const needsNothing = (buy: BuyNeeds, a: Alternative) => (buy.get(a.dish.id)?.items.length ?? 0) === 0;

const matchesFor = (buy: BuyNeeds | null): Record<Filter, (a: Alternative, current: PlanDish) => boolean> => ({
  all: () => true,
  quick: (a, cur) => a.dish.prep_mins < cur.prep_mins,
  light: (a) => a.dish.light,
  protein: (a) => a.dish.protein,
  cheap: (a) => (buy ? needsNothing(buy, a) : a.delta_paise < 0),
});

/** Filters that would show something (the active one always stays, so it can't vanish under you). */
export function visibleFilters(alts: readonly Alternative[], current: PlanDish, active: Filter, buy: BuyNeeds | null = null): Filter[] {
  const matches = matchesFor(buy);
  return FILTERS.filter((f) => f === active || alts.some((a) => matches[f](a, current)));
}

/** The active filter's options, then the search on top of them. */
export function filterAlternatives(alts: readonly Alternative[], current: PlanDish, filter: Filter, query: string, buy: BuyNeeds | null = null): Alternative[] {
  let out = alts.filter((a) => matchesFor(buy)[filter](a, current));
  if (filter === 'quick') out = [...out].sort((x, y) => x.dish.prep_mins - y.dish.prep_mins);
  if (filter === 'cheap' && !buy) out = [...out].sort((x, y) => x.delta_paise - y.delta_paise);
  // After buying, dishes you already have everything for come first (stable within each half).
  if (filter === 'all' && buy) out = [...out].sort((x, y) => Number(!needsNothing(buy, x)) - Number(!needsNothing(buy, y)));
  const q = query.trim().toLowerCase();
  return q ? out.filter((a) => a.dish.name.toLowerCase().includes(q)) : out;
}

/** "25 min, you have everything" / "25 min, needs carrots, peas", after buying. */
export function buyMeta(d: PlanDish, need: { items: readonly { name: string }[] } | undefined): string {
  const mins = pt('row.mins', { mins: d.prep_mins });
  const items = need?.items ?? [];
  return items.length ? pt('swap.meta.needs', { mins, items: items.map((i) => low(i.name.replace(/\s*\(.*\)\s*/, ''))).join(', ') }) : pt('swap.meta.have', { mins });
}

export function optionMeta(d: PlanDish): string {
  const tag = tagOf(d);
  const mins = pt('row.mins', { mins: d.prep_mins });
  return tag ? `${mins}, ${tag}` : mins;
}

export function formatDelta(paise: number): string {
  if (Math.abs(paise) < 50) return pt('swap.same'); // under half a rupee would read as ₹0
  return `${paise < 0 ? '−' : '+'}${formatPaise(Math.abs(paise))}`;
}

export function swapHeader(s: PlanState, day: number, slot: SwapSlot, bought = false): { title: string; note: string; meal: string } | null {
  const cur = src.currentDish(s, day, slot);
  if (!cur) return null;
  const d = dayDishes(s, day);
  const linked = slot === 'sabzi' && d.carry && !isSkipped(s, day, 'dinner');
  const meal = pt(`meal.${mealOf(slot, d.main)}` as PlanKey);
  const full = dayInfo(s, day).full;
  return {
    title: pt('swap.title', { dish: low(cur.name) }),
    note: linked ? pt('swap.note.linked', { day: full }) : pt(bought ? 'swap.note.bought' : 'swap.note', { day: full, meal }),
    meal,
  };
}

// ─── For the cook, beyond the plan ──────────────────────────────────────────────────────────────

/**
 * What the cook's message adds to the plan (cook-message.ts writes the words): "just me" portions and
 * plates made differently, by meal, and the household's own recipes for dishes on the day's menu.
 */
export function cookExtras(day: CookDay, index: number, recipes: Readonly<Record<string, MyRecipe>> = {}, addons: readonly Addon[] = []): CookExtras {
  const n = day.people;
  const byMeal: CookExtras['addons'] = {};
  for (const m of day.meals) {
    const xs = addons.filter((a) => a.key === `${index}:${m.slot}`).flatMap((a): CookAddon[] => {
      const d = src.dish(a.dish_id);
      if (!d) return [];
      const dish = { id: d.id, name: d.name, name_hi: d.name_hi };
      if (a.note === undefined) return [{ kind: 'dish', dish }];
      return [a.by === 'jain' ? { kind: 'no_og', dish } : { kind: 'note', dish, id: `${a.by}:${a.dish_id}`, note: a.note }];
    });
    if (xs.length) byMeal[m.slot] = xs;
  }
  const seen = new Set<string>();
  const own: CookExtras['recipes'] = [];
  for (const m of day.meals)
    for (const d of m.dishes) {
      const r = recipes[d.id];
      if (seen.has(d.id) || !r?.on) continue;
      seen.add(d.id);
      own.push({
        dish: { id: d.id, name: d.name, name_hi: d.name_hi }, people: n, serves: r.serves,
        ingredients: r.ingredients.map((l) => scaleLine(l, r.serves, n)),
        steps: r.steps.map((t) => ({ text: t, otherAmount: r.serves !== n && stepHasAmount(t) })),
      });
    }
  return { addons: byMeal, recipes: own };
}

// ─── Totals ───────────────────────────────────────────────────────────────────────────────────

export function totals(s: PlanState, h: PlanHousehold): { total: string; under: string; over: boolean } {
  const total = src.total(s);
  const left = h.budget_per_person_weekly_paise * h.members.length - total;
  return {
    total: pt('total.about', { amount: formatPaise(total) }),
    under: pt(left >= 0 ? 'total.under' : 'total.over', { amount: formatPaise(Math.abs(left)) }),
    over: left < 0,
  };
}

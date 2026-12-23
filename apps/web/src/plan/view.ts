/**
 * What the screen shows, derived from plan state. Pure: no React, no storage. Copy goes through pt()/ph().
 */
import { formatPaise, t } from '@/i18n';
import { MONTHS_SHORT, WEEKDAYS_EN, WEEKDAYS_HI, WEEKDAYS_SHORT, ph, pt, type PlanKey } from '@/i18n/plan';
import { scaleLine, stepHasAmount } from '@/recipes/scale';
import type { MyRecipe } from '@/recipes/types';
import type { Addon } from '@/store/doc';
import { MOCK_COSTS } from './mock-data';
import { mealOf, pickKey, skipKey } from './keys';
import { planSource as src } from './source';
import type { Alternative, DayDishes, MealSlot, PlanDish, PlanHousehold, PlanState, SwapSlot } from './types';

export const DAY_COLORS = ['#B8E0A8', '#C5D9F2', '#FAD2BC', '#DCD2F0', '#F6E2A0', '#B8E0A8', '#C5D9F2'] as const;

const low = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);
/** Monday = 0. */
const weekdayIndex = (iso: string) => (utc(iso).getUTCDay() + 6) % 7;

export const isSkipped = (s: PlanState, day: number, meal: MealSlot) => s.skipped[skipKey(day, meal)] === true;

export interface DayInfo {
  full: string;
  short: string;
  date: number;
  hi: string;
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
    hi: WEEKDAYS_HI[w]!,
    theme: d.theme ? pt(`theme.${d.theme}` as PlanKey) : null,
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
  return (d.dal?.prep_mins ?? 0) + (d.sabzi?.prep_mins ?? 0) + (d.base?.rice ? MOCK_COSTS.rice_mins : MOCK_COSTS.roti_mins);
}

/** Cooking minutes for the day: every meal being cooked (PLACEHOLDER times). */
export function dayMinutes(s: PlanState, day: number): number {
  const d = dayDishes(s, day);
  let mins = 0;
  if (!isSkipped(s, day, 'breakfast') && d.breakfast) mins += d.breakfast.prep_mins;
  if (!isSkipped(s, day, 'lunch') && (d.dal || d.sabzi)) mins += lunchMinutes(d);
  if (!isSkipped(s, day, 'snack') && d.snack) mins += d.snack.prep_mins;
  if (!isSkipped(s, day, 'dinner') && d.dinner) mins += d.carry ? MOCK_COSTS.carry_mins : d.dinner.prep_mins;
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
  action: { type: 'restore', meal },
});

function dishRow(s: PlanState, day: number, slot: 'breakfast' | 'snack' | 'dinner'): RowModel | null {
  if (isSkipped(s, day, slot)) return skippedRow(day, slot);
  const d = dayDishes(s, day);
  const dish = d[slot];
  if (!dish) return null;
  const base = { focusKey: `${day}:${slot}`, label: pt(SLOT_LABEL[slot]), action: { type: 'swap' as const, slot } };
  if (slot === 'dinner' && d.carry) {
    return {
      ...base,
      name: dish.name,
      meta: pt(isSkipped(s, day, 'lunch') ? 'row.cooked_fresh' : 'row.from_lunch'),
      plate: { dish, carry: true },
    };
  }
  const mins = pt('row.mins', { mins: dish.prep_mins });
  const meta = dish.side ? pt('row.with', { meta: mins, side: dish.side.name }) : mins;
  return { ...base, name: dish.name, meta: s.picks[pickKey(day, slot)] ? pt('row.pick', { meta }) : meta, plate: { dish, carry: false } };
}

export function mealRows(s: PlanState, day: number): { before: RowModel[]; after: RowModel[] } {
  const d = dayDishes(s, day);
  const before = [dishRow(s, day, 'breakfast')];
  if (isSkipped(s, day, 'lunch') && (d.dal || d.sabzi)) before.push(skippedRow(day, 'lunch'));
  const after = [dishRow(s, day, 'snack'), dishRow(s, day, 'dinner')];
  const keep = (r: RowModel | null): r is RowModel => r !== null;
  return { before: before.filter(keep), after: after.filter(keep) };
}

export interface LunchModel {
  mins: number;
  items: { slot: 'dal' | 'sabzi'; dish: PlanDish }[];
  sides: string;
  dishes: DayDishes;
}

/** The lunch card, or null when lunch is skipped (or there is none). */
export function lunchModel(s: PlanState, day: number): LunchModel | null {
  const d = dayDishes(s, day);
  if (isSkipped(s, day, 'lunch') || (!d.dal && !d.sabzi)) return null;
  const items: LunchModel['items'] = [];
  if (d.dal) items.push({ slot: 'dal', dish: d.dal });
  if (d.sabzi) items.push({ slot: 'sabzi', dish: d.sabzi });
  const papad = d.dal?.has_curd || d.sabzi?.has_curd;
  return { mins: lunchMinutes(d), items, sides: pt(papad ? 'lunch.sides.papad' : 'lunch.sides', { base: d.base?.name ?? '' }), dishes: d };
}

export function lunchText(s: PlanState, day: number): string {
  if (Object.keys(s.week.days[day]?.meals ?? {}).length === 0) return pt('week.unplanned');
  if (isSkipped(s, day, 'lunch')) return pt('week.lunch_out');
  const d = dayDishes(s, day);
  const parts = [d.dal?.name, d.sabzi?.name, d.base?.name].filter((x): x is string => !!x);
  return parts.map((t, k) => (k ? low(t) : t)).join(', ');
}

export function dinnerText(s: PlanState, day: number): string {
  if (isSkipped(s, day, 'dinner')) return pt('week.dinner_out');
  const d = dayDishes(s, day);
  if (!d.dinner) return '';
  return d.carry ? pt('week.dinner_carry', { dish: low(d.dinner.name) }) : pt('week.dinner', { dish: low(d.dinner.name) });
}

/** The two dots under a date: the lunch dishes, or the lunch dish and the dinner. */
export function stripDots(s: PlanState, day: number): [string, string] {
  const d = dayDishes(s, day);
  const first = d.dal ?? d.sabzi ?? d.breakfast;
  const second = d.dal && d.sabzi ? d.sabzi : d.dinner;
  return [first?.color ?? 'transparent', second?.color ?? 'transparent'];
}

/** Dishes that need soaking the night before. */
const SOAK: Readonly<Record<string, PlanKey>> = { rajma: 'soak.rajma', 'kala-chana': 'soak.kala-chana', lobia: 'soak.lobia' };

/** "the rajma" when tomorrow's lunch needs soaking tonight (and isn't skipped), else null. */
export function soakFor(s: PlanState, day: number): string | null {
  if (day + 1 >= s.week.days.length || isSkipped(s, day + 1, 'lunch')) return null;
  const tomorrow = dayDishes(s, day + 1);
  const key = (tomorrow.dal && SOAK[tomorrow.dal.id]) || (tomorrow.sabzi && SOAK[tomorrow.sabzi.id]);
  return key ? pt(key) : null;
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
  const tag = d.in_season ? pt('swap.tag.season') : d.protein ? pt('swap.tag.protein') : d.light ? pt('swap.tag.light') : '';
  const mins = pt('row.mins', { mins: d.prep_mins });
  return tag ? `${mins}, ${tag}` : mins;
}

export function formatDelta(paise: number): string {
  if (paise === 0) return pt('swap.same');
  return `${paise < 0 ? '−' : '+'}${formatPaise(Math.abs(paise))}`;
}

export function swapHeader(s: PlanState, day: number, slot: SwapSlot, bought = false): { title: string; note: string; meal: string } | null {
  const cur = src.currentDish(s, day, slot);
  if (!cur) return null;
  const d = dayDishes(s, day);
  const linked = slot === 'sabzi' && d.carry && !isSkipped(s, day, 'dinner');
  const meal = pt(`meal.${mealOf(slot)}` as PlanKey);
  const full = dayInfo(s, day).full;
  return {
    title: pt('swap.title', { dish: low(cur.name) }),
    note: linked ? pt('swap.note.linked', { day: full }) : pt(bought ? 'swap.note.bought' : 'swap.note', { day: full, meal }),
    meal,
  };
}

// ─── Cook's menu ──────────────────────────────────────────────────────────────────────────────

export interface CookRow {
  slot: string;
  food: string;
  /** "Just me" at this meal: one plate made differently, or one portion of another dish. */
  extra?: string[];
  plate: { kind: 'mini'; dish: PlanDish; carry: boolean } | { kind: 'thali'; dishes: DayDishes };
}

/** The household's own recipe for a dish on the menu, adjusted to the household. */
export interface CookRecipe {
  title: string;
  ingredients_title: string;
  ingredients: string[];
  steps_title: string;
  /** As written; a step whose amount is for a different number of people says so after it. */
  steps: string[];
}

export interface CookMenu {
  day: string;
  people: string;
  rows: CookRow[];
  note: string | null;
  recipes: CookRecipe[];
}

const withSide = (d: PlanDish) => (d.side ? `${d.name_hi}, ${d.side.name_hi}` : d.name_hi);

/** The day's dishes whose own recipe is on, in menu order, each once. */
function cookRecipes(d: DayDishes, on: (m: MealSlot) => boolean, n: number, recipes: Readonly<Record<string, MyRecipe>>): CookRecipe[] {
  const dishes = [on('breakfast') && d.breakfast, on('lunch') && d.dal, on('lunch') && d.sabzi, on('snack') && d.snack, on('dinner') && d.dinner];
  const seen = new Set<string>();
  const out: CookRecipe[] = [];
  for (const dish of dishes) {
    if (!dish || seen.has(dish.id)) continue;
    seen.add(dish.id);
    const r = recipes[dish.id];
    if (!r?.on) continue;
    out.push({
      title: ph('cook.recipe', { dish: dish.name_hi }),
      ingredients_title: ph(n === 1 ? 'cook.recipe.ingredients.one' : 'cook.recipe.ingredients', { n }),
      ingredients: r.ingredients.map((l) => scaleLine(l, r.serves, n)),
      steps_title: ph('cook.recipe.steps'),
      steps: r.steps.map((t) => (r.serves !== n && stepHasAmount(t) ? `${t} ${ph('cook.recipe.step_note', { n: r.serves })}` : t)),
    });
  }
  return out;
}

/** What one person has differently at a meal, for the cook (Hindi). */
function extrasFor(addons: readonly Addon[], day: number, slot: MealSlot): string[] {
  return addons.filter((a) => a.key === `${day}:${slot}`).map((a) => {
    const dish = src.dish(a.dish_id)?.name_hi ?? a.dish_id;
    if (a.note === undefined) return ph('cook.extra', { dish });
    return a.by === 'jain' ? ph('cook.extra.no_og', { dish }) : ph('cook.extra.note', { note: a.note });
  });
}

export function cookMenu(s: PlanState, day: number, h: PlanHousehold, recipes: Readonly<Record<string, MyRecipe>> = {}, addons: readonly Addon[] = []): CookMenu {
  const d = dayDishes(s, day);
  const n = h.members.length;
  const rows: CookRow[] = [];
  const on = (m: MealSlot) => !isSkipped(s, day, m);
  if (on('breakfast') && d.breakfast) rows.push({ slot: ph('cook.breakfast'), food: withSide(d.breakfast), plate: { kind: 'mini', dish: d.breakfast, carry: false } });
  if (on('lunch') && (d.dal || d.sabzi)) {
    const food = [d.dal?.name_hi, d.sabzi?.name_hi, d.base?.name_hi].filter(Boolean).join(', ');
    rows.push({ slot: ph('cook.lunch'), food, plate: { kind: 'thali', dishes: d } });
  }
  if (on('snack') && d.snack) rows.push({ slot: ph('cook.snack'), food: withSide(d.snack), plate: { kind: 'mini', dish: d.snack, carry: false } });
  if (on('dinner') && d.dinner) {
    const food = d.carry ? `${d.dinner.name_hi}, ${ph('cook.phulka')}` : withSide(d.dinner);
    rows.push({ slot: ph('cook.dinner'), food, plate: { kind: 'mini', dish: d.dinner, carry: d.carry } });
  }
  const both = d.carry && d.sabzi && on('lunch') && on('dinner');
  const slotOf: Record<string, MealSlot> = { [ph('cook.breakfast')]: 'breakfast', [ph('cook.lunch')]: 'lunch', [ph('cook.snack')]: 'snack', [ph('cook.dinner')]: 'dinner' };
  for (const r of rows) {
    const x = extrasFor(addons, day, slotOf[r.slot]!);
    if (x.length) r.extra = x;
  }
  return {
    day: dayInfo(s, day).hi,
    people: ph(n === 1 ? 'cook.people.one' : 'cook.people.other', { n }),
    rows,
    note: both ? ph('cook.both', { dish: d.sabzi!.name_hi }) : null,
    recipes: cookRecipes(d, on, n, recipes),
  };
}

/** The menu as a WhatsApp message. */
export function cookText(m: CookMenu): string {
  const lines = [m.day, m.people, '', ...m.rows.flatMap((r) => [`${r.slot}: ${r.food}`, ...(r.extra ?? []).map((x) => `  + ${x}`)])];
  if (m.note) lines.push('', m.note);
  for (const r of m.recipes) {
    lines.push('', `*${r.title}*`, r.ingredients_title, ...r.ingredients.map((x) => `- ${x}`), r.steps_title, ...r.steps.map((x, k) => `${k + 1}. ${x}`));
  }
  return lines.join('\n');
}

export function whatsappUrl(m: CookMenu): string {
  return `https://wa.me/?text=${encodeURIComponent(cookText(m))}`;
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

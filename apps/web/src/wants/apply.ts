/**
 * "Want something specific?": a picked dish, "Every Friday", and ways of eating, applied to the
 * shared document. Pure; every change goes through appStore.update, so Undo takes it back whole.
 *
 * - Everyone, a picked dish: at the day's main meal (lunch, or dinner when lunch isn't planned) it takes
 *   the sabzi's place and the dal stays (no sabzi: it goes next to the dal); at a light dinner it is the
 *   dinner, on its base. It is never carried into dinner: a
 *   dinner that ate the lunch sabzi keeps that sabzi, cooked fresh (it stays on the grocery list).
 *   So a veg household's fish touches only the meal it picked.
 * - Just me: one adult portion added to that meal (an add-on), shown on Home, /plan, the grocery list
 *   and the cook's message. The family's food stays the same.
 * - A way of eating: for everyone, each remaining meal it changes, whole (before → after); for one
 *   person, add-ons and notes. Rules that must hold (no onion or garlic, no gluten, vrat) check
 *   every remaining meal; one that breaks it with no replacement "Needs your choice", never left in.
 * - Turn off puts each changed meal back only if it is still as the way left it: the user's own
 *   swaps since then stay. Its add-ons go.
 */
import type { Meal } from '@mealapp/core';
import { CATALOGUE } from '@/groceries/build-list';
import { slotPassed } from '@/home/model';
import { WEEKDAYS_EN as WEEKDAYS_FULL } from '@/i18n/plan';
import { wt } from '@/i18n/want';
import { MOCK_BASES } from '@/plan/mock-data';
import { replanFromNow } from '@/plan/from-today';
import { planSource as src } from '@/plan/source';
import { dayOfWeekday, dayShort, weekdayAt } from '@/plan/week';
import type { PlanDish, PlanState } from '@/plan/types';
import { standing, withPlan, type ActiveWay, type Addon, type AppDoc, type MealKey, type Repeat, type WayChange, type WayKey, type Who } from '@/store/doc';
import { GLUTEN_EXTRA, NO_OG_SUFFIX, VRAT_OK, WAYS, WORDS, baseOfWant, type FoodKey, type MealSlotP } from './placeholder';

export type Slot = MealSlotP;
const MEALS: readonly Slot[] = ['breakfast', 'lunch', 'snack', 'dinner'];
const MEAL_LABEL_SHORT: Record<Slot, string> = { breakfast: 'breakfast', lunch: 'lunch', snack: 'snack', dinner: 'dinner' };

/** Now, in the week: today's index and the minute of the day. A meal whose time has passed is done. */
export interface Now { day: number; minutes: number }
export const WEEK_START: Now = { day: 0, minutes: 0 };

const key = (day: number, meal: Slot): MealKey => `${day}:${meal}`;
const sameMeal = (a: Meal | undefined, b: Meal | undefined) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const setMeal = (plan: PlanState, day: number, meal: Slot, m: Meal): PlanState => ({
  ...plan,
  week: { ...plan.week, days: plan.week.days.map((d, i) => (i === day ? { ...d, meals: { ...d.meals, [meal]: m } } : d)) },
});

/** A meal still to come: not past, not skipped, not cooked or eaten out. */
export function isOpen(doc: AppDoc, plan: PlanState, now: Now, day: number, meal: Slot): boolean {
  const m = plan.week.days[day]?.meals[meal];
  if (!m || plan.skipped[key(day, meal)] || doc.week.cooked[key(day, meal)] || doc.week.out[key(day, meal)]) return false;
  return day > now.day || (day === now.day && !slotPassed(meal, now.minutes));
}

const baseId = (b: 'rice' | 'roti' | 'none') => (b === 'rice' ? MOCK_BASES.rice.id : MOCK_BASES.phulka.id);

// ─── A picked dish ─────────────────────────────────────────────────────────────────────────────

/** The plan with one meal given this dish, for everyone (see the header for lunch and dinner). */
export function wantMeal(plan: PlanState, day: number, meal: 'lunch' | 'dinner', dishId: string): PlanState {
  const cur = plan.week.days[day]?.meals[meal];
  const base = baseOfWant(dishId);
  const isMain = !!cur && src.dayDishes(plan, day).main === meal;
  let next: Meal;
  if (!isMain || !cur) {
    next = base === 'none' ? { shape: 'standalone', slot: meal, dish_id: dishId } : { shape: 'plate', slot: meal, base_id: baseId(base), dish_id: dishId };
  } else if (cur.shape === 'thali') {
    next = { ...cur, sabzi_id: dishId };
  } else if (cur.shape === 'plate') {
    const one = src.dish(cur.dish_id);
    next = one?.kind === 'dal'
      ? { shape: 'thali', slot: meal, base_id: cur.base_id, dal_id: cur.dish_id, sabzi_id: dishId }
      : { ...cur, dish_id: dishId };
  } else {
    next = base === 'none' ? { shape: 'standalone', slot: meal, dish_id: dishId } : { shape: 'plate', slot: meal, base_id: baseId(base), dish_id: dishId };
  }
  // A dinner that carried the lunch sabzi keeps it (its own Meal is unchanged), now cooked fresh.
  const skipped = { ...plan.skipped };
  delete skipped[key(day, meal)];
  const picks = { ...plan.picks, [`${day}:${isMain ? 'sabzi' : 'dinner'}`]: true as const };
  return { ...setMeal(plan, day, meal, next), skipped, picks };
}

/** Apply a pick. Everyone: the meal changes. Just me: one portion is added to it (one per meal). */
export function applyWant(doc: AppDoc, a: { dish_id: string; who: Who; day: number; meal: 'lunch' | 'dinner' }): AppDoc {
  const plan = doc.week.plan;
  if (!plan) return doc;
  if (a.who === 'all') return withPlan(doc, wantMeal(plan, a.day, a.meal, a.dish_id));
  const k = key(a.day, a.meal);
  const addons: Addon[] = [...doc.week.addons.filter((x) => !(x.key === k && x.by === 'want')), { key: k, dish_id: a.dish_id, by: 'want' }];
  return { ...doc, week: { ...doc.week, addons } };
}

/** "Every Friday": Friday dinner, this week (if it's still to come) and every new week, until turned off. */
export const REPEAT_WEEKDAY = 4;
export function addRepeat(doc: AppDoc, dishId: string, who: Who, now: Now): AppDoc {
  const r: Repeat = { id: `${dishId}@${REPEAT_WEEKDAY}`, dish_id: dishId, who, weekday: REPEAT_WEEKDAY };
  const repeats = [...doc.repeats.filter((x) => x.id !== r.id), r];
  const n = { ...doc, repeats };
  const day = dayOfWeekday(n.week.week_of, REPEAT_WEEKDAY);
  return n.week.plan && isOpen(n, n.week.plan, now, day, 'dinner') ? applyWant(n, { dish_id: dishId, who, day, meal: 'dinner' }) : n;
}
/** Turned off: no more in new weeks. This week's meal stays (Undo, or a swap, changes it). */
export const removeRepeat = (doc: AppDoc, id: string): AppDoc => ({ ...doc, repeats: doc.repeats.filter((r) => r.id !== id) });

// ─── Ways of eating ────────────────────────────────────────────────────────────────────────────

const ingredientsOf = (dishId: string): string[] => CATALOGUE.dishes.get(dishId)?.ingredients.map((i) => i.ingredient_id) ?? [];
const baseIngredients = (id: string): string[] => CATALOGUE.bases.get(id)?.ingredients.map((i) => i.ingredient_id) ?? (id === MOCK_BASES.phulka.id ? ['atta'] : id === MOCK_BASES.rice.id ? ['rice'] : []);
const hasGluten = (id: string) => GLUTEN_EXTRA.has(id) || (CATALOGUE.ingredients.get(id)?.allergens.includes('gluten') ?? false);

/** Does this food fit the rule? Unknown recipes fail (never called safe without knowing). */
function fits(check: 'onion_garlic' | 'gluten' | 'vrat', ids: readonly string[], known: boolean): boolean {
  if (!known) return false;
  if (check === 'onion_garlic') return !ids.some((i) => i === 'onion' || i === 'garlic');
  if (check === 'gluten') return !ids.some(hasGluten);
  return ids.every((i) => VRAT_OK.has(i));
}
const dishFits = (check: 'onion_garlic' | 'gluten' | 'vrat', id: string) => fits(check, ingredientsOf(id), CATALOGUE.dishes.has(id));
const baseFits = (check: 'onion_garlic' | 'gluten' | 'vrat', id: string) => fits(check, baseIngredients(id), true);

const dishIdsOf = (m: Meal): string[] => (m.shape === 'thali' ? [m.dal_id, m.sabzi_id] : m.shape === 'leftovers' ? [] : [m.dish_id]);
const baseOf = (m: Meal): string | null => (m.shape === 'thali' || m.shape === 'plate' ? m.base_id : null);
const replaceDish = (m: Meal, from: string, to: string): Meal => {
  if (m.shape === 'thali') return { ...m, dal_id: m.dal_id === from ? to : m.dal_id, sabzi_id: m.sabzi_id === from ? to : m.sabzi_id };
  if (m.shape === 'plate' || m.shape === 'standalone') return m.dish_id === from ? { ...m, dish_id: to } : m;
  return m;
};
const withBase = (m: Meal, base: string): Meal => (m.shape === 'thali' || m.shape === 'plate' ? { ...m, base_id: base } : m);

export type RowKind = 'change' | 'addon' | 'note' | 'choice';
export interface WayRow {
  /** `day:meal` */
  id: string;
  day: number;
  meal: Slot;
  /** "Thu breakfast" */
  when: string;
  kind: RowKind;
  /** What's there now (for the plate and "Instead of …"). */
  fromText: string;
  fromDish: PlanDish | null;
  /** What it becomes, or the add-on, or the note; for a choice, the dish that breaks the rule. */
  toText: string;
  toDish: PlanDish | null;
  before?: Meal;
  after?: Meal;
  addon?: string;
}

const nameOf = (id: string) => src.dish(id)?.name ?? CATALOGUE.dishes.get(id)?.name ?? id;
const baseName = (id: string | null) => (id ? Object.values(MOCK_BASES).find((b) => b.id === id)?.name ?? '' : '');
/**
 * A whole meal in one line: "Dal tadka and aloo methi, rice". Versions without onion or garlic say
 * so once at the end, not after every dish.
 */
function mealText(m: Meal): string {
  const ids = dishIdsOf(m);
  const noOg = ids.some((id) => id.endsWith(NO_OG_SUFFIX));
  const names = ids.map((id) => low(nameOf(id).replace(/, no onion or garlic$/, '')));
  const b = baseName(baseOf(m));
  return cap([names.join(' and '), ...(b ? [low(b)] : []), ...(noOg ? ['no onion or garlic'] : [])].join(', '));
}
/** "Kadhi pakora, plus grilled paneer": the family's dish and one person's extra (design v4). */
const plus = (dishId: string, addon: string) => `${nameOf(dishId)}, plus ${low(nameOf(addon))}`;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const low = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/**
 * What a way of eating would do to the rest of the week. `vratDay`: the fasting day's weekday, Monday = 0 (vrat only).
 * Everyone: one row per meal it changes, or a "choice" row where a meal breaks the rule and nothing
 * replaces it. Just me: add-ons and notes, and the same choices.
 */
export function wayRows(doc: AppDoc, wayKey: WayKey, who: Who, now: Now, vratDay: number | null = null): WayRow[] {
  const plan = doc.week.plan;
  if (!plan) return [];
  const way = WAYS[wayKey];
  const rows: WayRow[] = [];
  for (let day = now.day; day < plan.week.days.length; day++) {
    if (way.check === 'vrat' && weekdayAt(plan.week.week_of, day) !== vratDay) continue;
    const meals = plan.week.days[day]!.meals;
    // A carried dinner follows its lunch sabzi when the way changes it (everyone).
    let sabziMap: [string, string] | null = null;
    for (const meal of MEALS) {
      const m = meals[meal];
      if (!m || m.shape === 'leftovers' || !isOpen(doc, plan, now, day, meal)) continue;
      const when = `${dayShort(plan.week.week_of, day)} ${MEAL_LABEL_SHORT[meal]}`;
      const base = { id: key(day, meal), day, meal, when, fromText: mealText(m), fromDish: src.dish(dishIdsOf(m)[0] ?? '') ?? null };
      const check = way.check;

      if (check === 'vrat') {
        const ok = dishIdsOf(m).every((id) => dishFits('vrat', id)) && (baseOf(m) === null || baseFits('vrat', baseOf(m)!));
        if (ok) continue;
        if (who === 'all') {
          const to = way.meal?.[meal];
          if (to && dishFits('vrat', to)) {
            const after: Meal = { shape: 'standalone', slot: meal, dish_id: to };
            rows.push({ ...base, kind: 'change', toText: nameOf(to), toDish: src.dish(to) ?? null, before: m, after });
          } else rows.push({ ...base, kind: 'choice', toText: base.fromText, toDish: base.fromDish });
        } else {
          const to = way.meMeal?.[meal];
          if (to) rows.push({ ...base, kind: 'addon', toText: nameOf(to), toDish: src.dish(to) ?? null, addon: to });
          else rows.push({ ...base, kind: 'choice', toText: base.fromText, toDish: base.fromDish });
        }
        continue;
      }

      if (who === 'all') {
        let after: Meal = m;
        if (meal === 'dinner' && sabziMap && m.shape === 'plate' && m.dish_id === sabziMap[0]) after = { ...m, dish_id: sabziMap[1] };
        for (const id of dishIdsOf(after)) {
          const to = way.swap[id];
          if (to && (!check || dishFits(check, to))) after = replaceDish(after, id, to);
        }
        const b = baseOf(after);
        if (check && b && !baseFits(check, b) && way.riceForRoti) after = withBase(after, MOCK_BASES.rice.id);
        if (meal === 'lunch' && m.shape === 'thali' && after.shape === 'thali' && after.sabzi_id !== m.sabzi_id) sabziMap = [m.sabzi_id, after.sabzi_id];
        const stillBad = check ? dishIdsOf(after).some((id) => !dishFits(check, id)) || (baseOf(after) !== null && !baseFits(check, baseOf(after)!)) : false;
        if (!sameMeal(after, m)) {
          const first = dishIdsOf(after).find((id) => !dishIdsOf(m).includes(id)) ?? dishIdsOf(after)[0] ?? '';
          rows.push({ ...base, kind: 'change', toText: mealText(after), toDish: src.dish(first) ?? null, before: m, after });
        }
        if (stillBad) {
          const bad = dishIdsOf(after).find((id) => !dishFits(check!, id));
          rows.push({ ...base, id: `${base.id}:choice`, kind: 'choice', toText: bad ? nameOf(bad) : base.fromText, toDish: bad ? src.dish(bad) ?? null : base.fromDish });
        }
        continue;
      }

      // Just me
      let bad = false;
      for (const id of dishIdsOf(m)) {
        const e = way.me[id];
        if (e && 'addon' in e && (!check || dishFits(check, e.addon))) rows.push({ ...base, id: `${base.id}:${id}`, kind: 'addon', toText: plus(id, e.addon), toDish: src.dish(e.addon) ?? null, addon: e.addon });
        else if (e && 'note' in e) rows.push({ ...base, id: `${base.id}:${id}`, kind: 'note', toText: e.note, toDish: src.dish(id) ?? null });
        else if (check && !dishFits(check, id)) bad = true;
      }
      const b = baseOf(m);
      if (check && b && !baseFits(check, b)) {
        if (way.riceForRoti) rows.push({ ...base, id: `${base.id}:base`, kind: 'addon', toText: plus(dishIdsOf(m)[0] ?? '', 'rice-portion'), toDish: src.dish('rice-portion') ?? null, addon: 'rice-portion' });
        else bad = true;
      }
      if (bad) rows.push({ ...base, id: `${base.id}:choice`, kind: 'choice', toText: base.fromText, toDish: base.fromDish });
    }
  }
  return rows;
}

/** Turn the active way off: changed meals back where they are still as it left them; its add-ons go. */
export function turnOffWay(doc: AppDoc): AppDoc {
  const way = doc.week.way;
  let n: AppDoc = { ...doc, ways: [] };
  if (!way) return n;
  let plan = n.week.plan;
  if (plan) {
    for (const c of way.changes) {
      if (sameMeal(plan.week.days[c.day]?.meals[c.meal], c.after)) plan = setMeal(plan, c.day, c.meal, c.before);
    }
    n = withPlan(n, plan);
  }
  return { ...n, week: { ...n.week, way: null, addons: n.week.addons.filter((a) => a.by !== way.key) } };
}

/**
 * Apply a way of eating: the ticked rows (`dropped` are unticked row ids). Any way already on is
 * turned off first. "From now on" also keeps it for new weeks.
 */
export function applyWay(doc: AppDoc, a: { key: WayKey; who: Who; span: 'week' | 'always'; dropped: readonly string[]; now: Now; day: number | null }): AppDoc {
  let n = turnOffWay(doc);
  const rows = wayRows(n, a.key, a.who, a.now, a.day).filter((r) => !a.dropped.includes(r.id));
  const changes: WayChange[] = [];
  let plan = n.week.plan;
  const addons: Addon[] = [...n.week.addons];
  for (const r of rows) {
    if (r.kind === 'change' && plan && r.before && r.after) {
      plan = setMeal(plan, r.day, r.meal, r.after);
      changes.push({ day: r.day, meal: r.meal, before: r.before, after: r.after });
    }
    if (r.kind === 'addon' && r.addon) addons.push({ key: key(r.day, r.meal), dish_id: r.addon, by: a.key });
    if (r.kind === 'note' && r.toDish) addons.push({ key: key(r.day, r.meal), dish_id: r.toDish.id, by: a.key, note: r.toText });
  }
  if (plan) n = withPlan(n, plan);
  const all = wayRows(doc, a.key, a.who, a.now, a.day);
  const droppedDishes = all.filter((r) => a.dropped.includes(r.id)).map((r) => r.fromDish?.id).filter((x): x is string => !!x);
  const way: ActiveWay = { key: a.key, who: a.who, span: a.span, day: a.day, changes, dropped: [...a.dropped] };
  return {
    ...n,
    week: { ...n.week, way, addons },
    ways: a.span === 'always' ? [{ key: a.key, who: a.who, day: a.day, dropped: droppedDishes }] : [],
  };
}

/** Meals still breaking the active way's rule (and nothing replaces them): "Needs your choice". */
export function needsChoice(doc: AppDoc, now: Now): WayRow[] {
  const w = doc.week.way;
  if (!w || !WAYS[w.key].check) return [];
  return wayRows({ ...doc, week: { ...doc.week, way: null } }, w.key, w.who, now, w.day).filter((r) => r.kind === 'choice');
}

// ─── New weeks: repeats and "from now on" ──────────────────────────────────────────────────────

/** A newly planned week gets the household's repeats and its standing way of eating. */
export function standingApply(doc: AppDoc, now: Now = WEEK_START): AppDoc {
  let n = doc;
  // Only into a dinner still planned (not one that has passed, or is eaten out).
  for (const r of doc.repeats) {
    const day = dayOfWeekday(n.week.week_of, r.weekday);
    if (n.week.plan && isOpen(n, n.week.plan, now, day, 'dinner')) n = applyWant(n, { dish_id: r.dish_id, who: r.who, day, meal: 'dinner' });
  }
  const s = doc.ways[0];
  if (s && n.week.plan) {
    const rows = wayRows(n, s.key, s.who, now, s.day);
    const dropped = rows.filter((r) => r.fromDish && s.dropped.includes(r.fromDish.id)).map((r) => r.id);
    n = { ...applyWay({ ...n, ways: [] }, { key: s.key, who: s.who, span: 'always', dropped, now, day: s.day }), ways: doc.ways };
  }
  return n;
}
standing.apply = standingApply;

/**
 * The household's answers changed: the rest of the week is planned again for them, with the repeats and
 * the way of eating put back on top. Meals already past, cooked or eaten out stay as they were. A meal still to come that is set to eating
 * out stays out, over the new week's dish (it is there if they cook after all).
 */
export function replanWeek(doc: AppDoc, fresh: PlanState, now: Now): AppDoc {
  const old = doc.week.plan;
  if (!old) return doc;
  const ahead = (day: number, meal: Slot) => day > now.day || (day === now.day && !slotPassed(meal, now.minutes));
  const isOut = (day: number, meal: Slot) => doc.week.out[key(day, meal)] === true;
  const done = (day: number, meal: Slot) => doc.week.cooked[key(day, meal)] === true || (isOut(day, meal) && !ahead(day, meal));
  const next = replanFromNow(old, fresh, now.day, now.minutes, done);
  const skipped = { ...next.skipped };
  next.week.days.forEach((d, day) => { for (const m of MEALS) if (d.meals[m] && isOut(day, m)) skipped[key(day, m)] = true; });
  const plan = { ...next, skipped };
  const way = doc.week.way;
  const n = standingApply(withPlan({ ...doc, week: { ...doc.week, way: null, addons: doc.week.addons.filter((a) => a.by === 'want') } }, { ...plan, never: doc.never }), now);
  return way?.span === 'week' ? applyWay(n, { key: way.key, who: way.who, span: 'week', dropped: [], now, day: way.day }) : n;
}

/** "High protein for everyone, this week" */
export function wayText(w: Pick<ActiveWay, 'key' | 'who' | 'span' | 'day'>): string {
  return wt('way.text', {
    label: WAYS[w.key].label,
    day: w.day !== null ? wt('way.on_day', { day: WEEKDAYS_FULL[w.day] ?? '' }) : '',
    who: wt(w.who === 'me' ? 'way.for_you' : 'way.for_all'),
    span: wt(w.span === 'week' ? 'way.week' : 'way.always'),
  });
}

/** What the user typed, matched locally to a food or a way of eating (no AI call). Null: a miss. */
export function matchWant(text: string): { kind: 'food'; key: FoodKey } | { kind: 'way'; key: WayKey } | null {
  const t = text.trim();
  if (!t) return null;
  const hit = WORDS.find((w) => w.re.test(t));
  if (!hit) return null;
  return hit.kind === 'food' ? { kind: 'food', key: hit.key as FoodKey } : { kind: 'way', key: hit.key as WayKey };
}

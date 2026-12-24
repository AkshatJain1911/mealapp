/**
 * The real PlanSource: core's planner over the seed dataset, for the household onboarding described.
 * Every edit is re-checked with core's validateDay (diet, veg days, bases, rice, cook time) and
 * re-costed with core's grocery list, so a swap is held to the rules the planner itself follows.
 *
 * All money is an ESTIMATE from seed prices. Milk, fruit and other essentials aren't in the plan yet.
 */
import {
  SLOT_ORDER, accompanimentsFor, addDays, buildCatalogue, cookingFor, cuisineFit, groceryList, isCarriedForward, isProteinDish, mealBaseId,
  mealDishIds, nonvegSittingsPerWeek, planWeek, prepNotes, seasonFit, seasonOf, themeMatches, validateDay, weekdayOf,
  type Catalogue, type CuisineFit, type Day, type Household, type Meal, type Quantities, type Weekday,
} from '@mealapp/core';
import { accompaniments, bases, dishProteinPerServing, dishes, indexIngredients, ingredients, isPulseCourse, priceSeeds, type Dish } from '@mealapp/data';
import { mealOf, pickKey, skipKey } from './keys';
import type {
  Alternative, ChangeResult, CookDay, CookQty, DayDishes, DishKind, MealSlot, PickKey, PlanBase, PlanDish, PlanSource, PlanState, Side, SwapSlot,
} from './types';
import { BASE_VISUALS, visualFor } from './visuals';
import { NO_OG_SUFFIX, VRAT_MEALS, WANT_INGREDIENTS, WANT_PLAN_DISHES, WANT_PRICES, WANT_RECIPES } from '@/wants/placeholder';

/** What the planner plans from: the dataset only. */
const catalogueOf = (ds: readonly Dish[]): Catalogue => buildCatalogue(ds, bases, ingredients, priceSeeds, accompaniments);
/**
 * What every plan is read, checked and costed with: the dataset plus the recipes only a household's
 * own pick puts in a plan ("Want something specific?", no-onion-or-garlic versions) and the design
 * week's (plans saved before the real planner). Swaps, shuffle and new weeks offer only `dishes`.
 */
const CAT = buildCatalogue([...dishes, ...WANT_RECIPES], bases, [...ingredients, ...WANT_INGREDIENTS], [...priceSeeds, ...WANT_PRICES], accompaniments);
const WANT_LOOK = new Map(WANT_PLAN_DISHES.map((d) => [d.id, d]));
const INGREDIENTS = indexIngredients([...ingredients, ...WANT_INGREDIENTS]);
const ORDER = new Map(dishes.map((d, i) => [d.id, i]));

/** The leftovers night has no dish in core; on screen it is drawn and listed as this one. */
export const LEFTOVERS_ID = 'leftovers';
const LEFTOVERS: PlanDish = {
  id: LEFTOVERS_ID, name: 'Leftovers night', name_hi: 'बचा हुआ खाना', kind: 'dinner', prep_mins: 0,
  color: '#B9573A', fleck: '#EFCB63', shape: 'three', light: true, protein: false, in_season: false, paneer: false,
};

// ─── Core → screen ────────────────────────────────────────────────────────────────────────────

const hasIngredient = (d: Dish, id: string) => d.ingredients.some((x) => x.ingredient_id === id);
export const isPaneer = (d: Dish) => hasIngredient(d, 'paneer');

/** "Aloo Paratha (2) with Dahi" → "Aloo paratha": portions go, and dahi is shown as the side. */
export function displayName(name: string): string {
  const s = name.replace(/\s*\([^)]*\)/g, '').replace(/ with Dahi$/, '').trim();
  return s.charAt(0) + s.slice(1).toLowerCase();
}

function kindOf(d: Dish): DishKind {
  if (isPulseCourse(d.course)) return 'dal';
  if (d.course === 'sabzi') return d.texture === 'dry' ? 'dry' : 'gravy';
  if (d.meal_slots.includes('snack')) return 'snack';
  return d.meal_slots.includes('breakfast') ? 'breakfast' : 'dinner';
}

/** Tagged high protein: paneer, soya, egg, meat, fish, or a real helping of pulses. */
const highProtein = (d: Dish) => isProteinDish(d, CAT) ||
  (dishProteinPerServing(d, INGREDIENTS) >= 10 &&
    d.ingredients.some((x) => x.qty_per_serving >= 25 && CAT.ingredients.get(x.ingredient_id)?.food_group === 'pulse'));

export function toPlanDish(d: Dish, date?: string): PlanDish {
  // A no-onion-or-garlic version looks like its dish; a picked dish keeps its own drawing and name.
  const og = d.id.endsWith(NO_OG_SUFFIX);
  const of = og ? d.id.slice(0, -NO_OG_SUFFIX.length) : d.id;
  const want = WANT_LOOK.get(of);
  const [color, fleck, shape = 'bowl'] = want ? [want.color, want.fleck, want.shape] : visualFor(of);
  const name = want ? (og ? `${want.name}, no onion or garlic` : want.name) : displayName(d.name);
  return {
    id: d.id, name, name_hi: d.name_hi, kind: kindOf(d), prep_mins: d.prep_mins, color, fleck, shape,
    light: d.weight === 'light', protein: highProtein(d), paneer: isPaneer(d),
    in_season: date !== undefined && seasonFit(d, seasonOf(date), CAT) === 1,
  };
}

export function toPlanBase(id: string | undefined): PlanBase | null {
  const b = id === undefined ? undefined : CAT.bases.get(id);
  if (!b) return null;
  const [name, color, fleck] = BASE_VISUALS[b.id] ?? [b.name.toLowerCase(), '#E9CF9F', '#B58A52'];
  return { id: b.id, name, name_hi: b.name_hi, prep_mins: b.prep_mins, rice: b.kind === 'rice', color, fleck };
}

const SIDE_NAME: Readonly<Record<string, string>> = {
  dahi: 'dahi', salad: 'salad', papad: 'papad', sambar: 'sambar', 'coconut-chutney': 'coconut chutney', 'green-chutney': 'hari chutney',
};
const DAHI: Side = { id: 'dahi', name: 'dahi', name_hi: 'दही' };

export function sidesOf(meal: Meal): Side[] {
  const out = accompanimentsFor(meal, CAT).map((id): Side =>
    id === 'dahi' ? DAHI : { id, name: SIDE_NAME[id] ?? id, name_hi: CAT.accompaniments.get(id)!.name_hi });
  // Parathas and thepla carry their dahi in the recipe.
  if (mealDishIds(meal).some((id) => / with Dahi$/.test(CAT.dishes.get(id)!.name))) out.unshift(DAHI);
  return out;
}

export function joinNames(xs: readonly string[]): string {
  return xs.length < 2 ? xs[0] ?? '' : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}

/** A one-dish meal as a row: its minutes include the base, and the base and sides are "with …". */
export function mealDish(meal: Meal | undefined, date: string): PlanDish | null {
  if (!meal || meal.shape === 'thali') return null;
  if (meal.shape === 'leftovers') return LEFTOVERS;
  const d = toPlanDish(CAT.dishes.get(meal.dish_id)!, date);
  const base = toPlanBase(mealBaseId(meal));
  const sides: Side[] = [...(base ? [base] : []), ...sidesOf(meal)];
  return {
    ...d,
    prep_mins: d.prep_mins + (base?.prep_mins ?? 0),
    ...(sides.length ? { side: { name: joinNames(sides.map((x) => x.name)), name_hi: sides.map((x) => x.name_hi).join(', ') } } : {}),
  };
}

function dishesOnDay(day: Day): DayDishes {
  const { date, meals } = day;
  // A household that doesn't plan lunch has its full plate at dinner.
  const main = meals.lunch ? 'lunch' : 'dinner';
  const m = meals[main];
  let dal: PlanDish | null = null;
  let sabzi: PlanDish | null = null;
  if (m && m.shape !== 'leftovers')
    for (const id of mealDishIds(m)) {
      const d = CAT.dishes.get(id)!;
      if (isPulseCourse(d.course)) dal = toPlanDish(d, date);
      else sabzi = toPlanDish(d, date);
    }
  const carry = isCarriedForward(day, 'dinner');
  const dinner = main === 'lunch' || meals.dinner?.shape === 'leftovers' ? meals.dinner : undefined;
  return {
    main, dal, sabzi,
    base: m ? toPlanBase(mealBaseId(m)) : null,
    sides: m ? sidesOf(m) : [],
    breakfast: mealDish(meals.breakfast, date),
    snack: mealDish(meals.snack, date),
    dinner: carry ? sabzi ?? dal : mealDish(dinner, date),
    dinner_base: dinner ? toPlanBase(mealBaseId(dinner)) : null,
    carry,
    themed: carriesTheme(day),
  };
}

const dayDishes = (state: PlanState, day: number): DayDishes => dishesOnDay(state.week.days[day]!);

function currentDish(state: PlanState, day: number, slot: SwapSlot): PlanDish | null {
  const d = dayDishes(state, day);
  const cur = d[slot];
  if (slot !== 'dinner' || !d.carry || !cur) return cur;
  // Carried forward: only the fresh base is made, unless lunch is off and the sabzi has to be cooked now.
  const cooked = state.skipped[skipKey(day, 'lunch')] ? cur.prep_mins : 0;
  return { ...cur, prep_mins: cooked + (d.dinner_base?.prep_mins ?? 0) };
}

// ─── Cost ─────────────────────────────────────────────────────────────────────────────────────

/** The day without the meals the user isn't cooking. */
function cooked(state: PlanState, index: number, day: Day): Day {
  const meals = Object.fromEntries(Object.entries(day.meals).filter(([m]) => !state.skipped[skipKey(index, m as MealSlot)]));
  return { ...day, meals };
}

const hasOnionGarlic = (id: string) => CAT.dishes.get(id)?.ingredients.some((x) => x.ingredient_id === 'onion' || x.ingredient_id === 'garlic') ?? false;
const isNoOg = (id: string) => id.endsWith(NO_OG_SUFFIX);

/**
 * What a day buys and cooks. A meal kept free of onion and garlic, or eaten on a vrat, has its salad
 * and sambar made the same way. No-onion-or-garlic dishes only come from that way of eating for
 * everyone, so in a week that has one, a meal whose dishes never had any counts too.
 */
export function cookingFrom(week: readonly Day[], day: Day, household: Household, cat: Catalogue): ReturnType<typeof cookingFor> {
  const cooking = cookingFor(day, household, cat);
  const noOgWeek = week.some((d) => Object.values(d.meals).some((m) => m && mealDishIds(m).some(isNoOg)));
  const plain = (slot: MealSlot) => {
    const ids = mealDishIds(day.meals[slot]!);
    return ids.some((id) => isNoOg(id) || VRAT_MEALS.has(id)) || (noOgWeek && !ids.some(hasOnionGarlic));
  };
  return {
    ...cooking,
    accompaniments: cooking.accompaniments.map((a) => (plain(a.slot)
      ? { ...a, quantities: new Map([...a.quantities].filter(([id]) => id !== 'onion' && id !== 'garlic')) }
      : a)),
  };
}

const cookingOn = (state: PlanState, index: number, day: Day) => cookingFrom(state.week.days, cooked(state, index, day), state.household, CAT);

/** The week's shopping, re-listed: whole packs of perishables, plus this week's share of the staples. */
const total = (state: PlanState): number =>
  groceryList(state.week.days.map((d, i) => cookingOn(state, i, d)), CAT).total_paise;

// ─── Changing a dish ──────────────────────────────────────────────────────────────────────────

export const servings = (days: readonly Day[], is: (d: Dish) => boolean): number =>
  days.flatMap((d) => Object.values(d.meals)).filter((m) => m && mealDishIds(m).some((id) => is(CAT.dishes.get(id)!))).length;
const isNonveg = (d: Dish) => d.type === 'nonveg';

function carriesTheme(day: Day): boolean {
  return day.theme !== undefined && Object.values(day.meals).some((m) =>
    m && m.shape !== 'leftovers' && themeMatches(day.theme!, m, mealDishIds(m).map((id) => CAT.dishes.get(id)!), CAT));
}

/** Every way to serve one dish as a whole meal, the preferred base first. */
export function oneDishMeals(slot: MealSlot, d: Dish, preferred: string | undefined): Meal[] {
  if (d.texture === 'standalone') return [{ shape: 'standalone', slot, dish_id: d.id }];
  return [...bases]
    .filter((b) => d.bases.includes(b.kind))
    // A gravy at breakfast is puri-aloo or chole bhature, never a phulka meal (as in the planner).
    .filter((b) => slot !== 'breakfast' || d.texture !== 'gravy' || b.kind === 'puri' || b.kind === 'bhatura')
    .sort((a, b) => Number(b.id === preferred) - Number(a.id === preferred))
    .map((b) => ({ shape: 'plate', slot, base_id: b.id, dish_id: d.id }));
}

/** The day with one dish changed, in each way it could be served. A carried-forward dinner follows its sabzi. */
function variants(day: Day, slot: SwapSlot, id: string): Day[] {
  const main = dishesOnDay(day).main;
  const at = mealOf(slot, main);
  const cur = day.meals[at];
  const withMeal = (m: Meal): Day => ({ ...day, meals: { ...day.meals, [at]: m } });
  if (id === LEFTOVERS_ID) return at === 'dinner' ? [withMeal({ shape: 'leftovers', slot: 'dinner' })] : [];
  const d = CAT.dishes.get(id)!;
  const base = cur && mealBaseId(cur);
  if (slot !== 'dal' && slot !== 'sabzi') return oneDishMeals(at, d, base).map(withMeal);

  const changed: Day[] = cur?.shape === 'thali'
    ? [cur.base_id, ...bases.map((b) => b.id).filter((b) => b !== cur.base_id)].map((base_id) =>
        withMeal({ ...cur, base_id, ...(slot === 'dal' ? { dal_id: id } : { sabzi_id: id }) }))
    : oneDishMeals(at, d, base).map(withMeal);
  if (slot !== 'sabzi' || !isCarriedForward(day, 'dinner')) return changed;
  const dinners = oneDishMeals('dinner', d, mealBaseId(day.meals.dinner!));
  return changed.flatMap((x) => dinners.map((dinner) => ({ ...x, meals: { ...x.meals, dinner } })));
}

/** The first way to serve the dish that breaks no rule the day wasn't already breaking, or null. */
function fit(state: PlanState, day: number, slot: SwapSlot, id: string): Day | null {
  const now = state.week.days[day]!;
  const allowed = new Set<string>(validateDay(now, state.household, CAT).map((v) => v.code));
  // Eating something else instead of the carried-forward sabzi is the user's call; the toast says so.
  if (slot === 'dinner' && isCarriedForward(now, 'dinner')) allowed.add('dry_sabzi_not_carried');
  return variants(now, slot, id).find((x) => validateDay(x, state.household, CAT).every((v) => allowed.has(v.code))) ?? null;
}

/** Whether a dish is the right sort of thing for the slot. fit() then checks it against the day's rules. */
export function rightKind(day: Day, slot: SwapSlot, cur: PlanDish, d: Dish): boolean {
  if (d.occasion && day.theme !== 'special') return false;
  if (slot !== 'dal' && slot !== 'sabzi') return d.meal_slots.includes(slot);
  const main = dishesOnDay(day).main;
  if (!d.meal_slots.includes(main)) return false;
  if (day.meals[main]?.shape === 'thali') return slot === 'dal' ? isPulseCourse(d.course) : d.course === 'sabzi';
  // One-dish main meals: a sabzi for a sabzi; anything else (biryani, chole-puri) for another whole meal.
  return (CAT.dishes.get(cur.id)?.course === 'sabzi') === (d.course === 'sabzi');
}

export interface Option extends Alternative {
  day: Day;
  themed: boolean;
  season: number;
  /** How well it fits the household's cuisine choice. */
  cuisine: CuisineFit;
}

/** `costs: false`: skip re-costing the week for each dish (slow on a phone) where the difference isn't shown. */
export function options(state: PlanState, day: number, slot: SwapSlot, opts: { repeats?: boolean; costs?: boolean } = {}): Option[] {
  const now = state.week.days[day]!;
  const cur = dishesOnDay(now)[slot];
  if (!cur) return [];
  const days = state.week.days;
  const taken = new Set(opts.repeats ? [] : days.flatMap((d) => Object.values(d.meals).flatMap((m) => (m ? mealDishIds(m) : []))));
  const hasLeftovers = days.some((d) => Object.values(d.meals).some((m) => m?.shape === 'leftovers'));
  const costs = opts.costs !== false;
  const others = costs ? days.flatMap((d, i) => (i === day ? [] : [cookingOn(state, i, d)])) : [];
  const cost = (d: Day) => !costs ? 0 : groceryList([...others, cookingOn(state, day, d)], CAT).total_paise;
  const before = cost(now);
  const paneerElsewhere = servings(days.filter((_, i) => i !== day), isPaneer);

  const ids = dishes.filter((d) => d.id !== cur.id && !taken.has(d.id) && !state.never[d.id] && rightKind(now, slot, cur, d)).map((d) => d.id);
  if (slot === 'dinner' && !hasLeftovers && !state.never[LEFTOVERS_ID]) ids.push(LEFTOVERS_ID);

  const out: Option[] = [];
  for (const id of ids) {
    const next = fit(state, day, slot, id);
    if (!next) continue;
    const d = CAT.dishes.get(id);
    if (d && isPaneer(d) && paneerElsewhere + servings([next], isPaneer) > 1) continue; // paneer once a week
    out.push({
      day: next,
      dish: d === undefined ? LEFTOVERS : slot === 'dal' || slot === 'sabzi' ? toPlanDish(d, now.date) : mealDish(next.meals[slot], now.date)!,
      delta_paise: cost(next) - before,
      themed: carriesTheme(next),
      season: d ? seasonFit(d, seasonOf(now.date), CAT) : 0,
      cuisine: d ? cuisineFit(d, state.household) : 0,
    });
  }
  return out.sort(byFit);
}

/** Best fit: keeps the day's theme, then the cuisines they chose, then in season, then the catalogue's order. */
export const byFit = (a: Pick<Option, 'themed' | 'cuisine' | 'season' | 'dish'>, b: Pick<Option, 'themed' | 'cuisine' | 'season' | 'dish'>): number =>
  Number(b.themed) - Number(a.themed) || b.cuisine - a.cuisine || b.season - a.season || (ORDER.get(a.dish.id) ?? 999) - (ORDER.get(b.dish.id) ?? 999);

const getAlternatives = (state: PlanState, day: number, slot: SwapSlot): Alternative[] =>
  options(state, day, slot).map(({ dish, delta_paise }) => ({ dish, delta_paise }));

export const withDay = (state: PlanState, day: number, next: Day): PlanState =>
  ({ ...state, week: { ...state.week, days: state.week.days.map((d, i) => (i === day ? next : d)) } });

function applySwap(state: PlanState, day: number, slot: SwapSlot, dishId: string): ChangeResult {
  const next = fit(state, day, slot, dishId);
  if (!next) throw new Error(`${dishId} doesn't fit ${day}:${slot}`);
  const was = dayDishes(state, day);
  const now = dishesOnDay(next);
  const linked = slot === 'sabzi' && was.carry && !state.skipped[skipKey(day, 'dinner')];
  const leftDrySabzi = slot === 'dinner' && was.carry && dishId !== LEFTOVERS_ID && was.sabzi?.kind === 'dry' && was.base?.rice === true &&
    !state.skipped[skipKey(day, 'lunch')] ? was.sabzi : null;

  const picks: Partial<Record<PickKey, true>> = { ...state.picks };
  let at = slot;
  if ((slot === 'dal' || slot === 'sabzi') && next.meals[now.main]?.shape !== 'thali') {
    // A one-dish main meal can move between the two places (chole-puri for biryani): the pick moves with it.
    delete picks[pickKey(day, 'dal')];
    delete picks[pickKey(day, 'sabzi')];
    at = now.dal ? 'dal' : 'sabzi';
  }
  picks[pickKey(day, at)] = true;
  return {
    state: { ...withDay(state, day, next), picks },
    effect: { type: 'swap', slot, dish: now[at]!, linked, leftDrySabzi },
  };
}

function skipMeal(state: PlanState, day: number, meal: MealSlot): ChangeResult {
  return { state: { ...state, skipped: { ...state.skipped, [skipKey(day, meal)]: true } }, effect: { type: 'skip' } };
}

function restoreMeal(state: PlanState, day: number, meal: MealSlot): ChangeResult {
  const skipped = { ...state.skipped };
  delete skipped[skipKey(day, meal)];
  return { state: { ...state, skipped }, effect: { type: 'restore' } };
}

/**
 * What the app may choose by itself (shuffle, or replacing a "never"): from the regions they chose, on the
 * day's theme if the day was, in season if possible, and no more meat or fish than the household's usual week.
 */
function autoOptions(state: PlanState, day: number, slot: SwapSlot, opts?: { repeats?: boolean }): Option[] {
  const days = state.week.days;
  const nonvegMax = Math.max(nonvegSittingsPerWeek(state.household).max, servings(days, isNonveg));
  let out = options(state, day, slot, opts).filter((o) =>
    o.dish.id !== LEFTOVERS_ID && servings(days.map((d, i) => (i === day ? o.day : d)), isNonveg) <= nonvegMax);
  const prefer = (is: (o: Option) => boolean) => { if (out.some(is)) out = out.filter(is); };
  // Region first: a day may lose its theme, but a South Indian week never shuffles into rajma.
  prefer((o) => o.cuisine > -2);
  if (carriesTheme(days[day]!)) prefer((o) => o.themed);
  prefer((o) => o.season >= 0);
  return out;
}

const SWAP_SLOTS: readonly SwapSlot[] = ['breakfast', 'dal', 'sabzi', 'snack', 'dinner'];

function neverSuggest(state: PlanState, day: number, slot: SwapSlot): ChangeResult {
  const d = dayDishes(state, day);
  // "Never" on a carried-forward dinner is about the sabzi itself, so it is replaced at lunch too.
  const at: SwapSlot = slot === 'dinner' && d.carry ? 'sabzi' : slot;
  const removed = d[at];
  if (!removed) throw new Error(`Nothing at ${day}:${slot}`);
  let next: PlanState = { ...state, never: { ...state.never, [removed.id]: true } };
  let replacement: PlanDish | null = null;
  // The planner may cook a dish on two days of the week: it goes from both.
  state.week.days.forEach((_, i) => {
    for (const s of SWAP_SLOTS) {
      const x = dayDishes(next, i);
      if (x[s]?.id !== removed.id || (s === 'dinner' && x.carry)) continue;
      const best = autoOptions(next, i, s)[0] ?? autoOptions(next, i, s, { repeats: true })[0];
      if (!best) continue;
      next = withDay(next, i, best.day);
      const picks = { ...next.picks };
      delete picks[pickKey(i, s)];
      next = { ...next, picks };
      if (i === day && s === at) replacement = best.dish;
    }
  });
  return { state: next, effect: { type: 'never', removed, replacement } };
}

const SHUFFLE_OFFSET: Record<SwapSlot, number> = { breakfast: 1, dal: 3, sabzi: 4, snack: 1, dinner: 2 };

/** New dishes for the day, except the user's picks, carried-forward and leftovers dinners, and skipped meals. */
function shuffleDay(state: PlanState, day: number): ChangeResult {
  const turn = state.spins + 1;
  const d = dayDishes(state, day);
  const before = new Set(SWAP_SLOTS.map((s) => d[s]?.id));
  let next = state;
  for (const slot of SWAP_SLOTS) {
    if (!d[slot] || (slot === 'dinner' && (d.carry || d.dinner?.id === LEFTOVERS_ID))) continue;
    if (state.picks[pickKey(day, slot)] || state.skipped[skipKey(day, mealOf(slot, d.main))]) continue;
    const c = autoOptions(next, day, slot).filter((o) => !before.has(o.dish.id) && o.cuisine > -2); // nothing left from their regions: keep the dish
    if (c.length) next = withDay(next, day, c[(turn * 3 + SHUFFLE_OFFSET[slot]) % c.length]!.day);
  }
  const keptPicks = Object.keys(state.picks).some((k) => k.startsWith(`${day}:`));
  return { state: { ...next, spins: turn }, effect: { type: 'shuffle', keptPicks } };
}

// ─── The week ─────────────────────────────────────────────────────────────────────────────────

/** Different weeks get different plans, and the same answers in the same week get the same one. */
const seedFor = (weekOf: string): number => Math.round(Date.parse(`${weekOf}T00:00:00Z`) / (7 * 86_400_000));

function makePlan(household: Household, weekOf: string, never: PlanState['never'] = {}, away: readonly Weekday[] = []): PlanState {
  const h: Household = never[LEFTOVERS_ID] ? { ...household, leftovers_day: null } : household;
  const opts = { week_of: weekOf, seed: seedFor(weekOf), away_days: away };
  let week;
  try {
    week = planWeek(h, catalogueOf(dishes.filter((d) => !never[d.id])), opts).week;
  } catch {
    // So much is on the "never" list that no week can be built from the rest: plan from everything.
    week = planWeek(h, CAT, opts).week;
  }
  return { household, week, picks: {}, skipped: {}, never, spins: 0 };
}

/** What a soak-overnight dish puts in water. */
const isSoaked = (id: string) => id === 'sabudana' || CAT.ingredients.get(id)!.food_group === 'pulse';

function soakTonight(state: PlanState, day: number): ReturnType<PlanSource['soakTonight']> {
  const days = state.week.days.map((d, i) => cooked(state, i, d));
  const notes = prepNotes({ ...state.week, days }, CAT).filter((n) => n.evening_of === addDays(state.week.week_of, day));
  const what = notes.flatMap((n) => CAT.dishes.get(n.dish_id)!.ingredients
    .filter((x) => isSoaked(x.ingredient_id))
    .map((x) => CAT.ingredients.get(x.ingredient_id)!.name.replace(/\s*\([^)]*\)/g, '').toLowerCase()));
  return what.length ? { what: [...new Set(what)], meals: [...new Set(notes.map((n) => n.slot))] } : null;
}

// ─── The cook ─────────────────────────────────────────────────────────────────────────────────

/** 30 g atta a roti (CLAUDE.md, portions). Puri and the rest have no measured weight, so only the flour is given. */
const ATTA_PER_PHULKA_G = 30;
/** Sides that are cooked, not just put on the table: their main ingredients are worth listing. */
const COOKED_SIDES = new Set(['sambar', 'coconut-chutney']);

const toQty = (q: Quantities): CookQty[] =>
  [...q].map(([id, qty]) => ({ id, qty, unit: CAT.ingredients.get(id)!.base_unit }));

function cookDay(state: PlanState, index: number): CookDay {
  const day = cooked(state, index, state.week.days[index]!);
  const cooking = cookingOn(state, index, day);
  const meals = SLOT_ORDER.flatMap((slot): CookDay['meals'] => {
    const meal = day.meals[slot];
    if (!meal) return [];
    const base = cooking.bases.find((b) => b.slot === slot);
    const plan = toPlanBase(base?.base_id);
    return [{
      slot,
      leftovers: meal.shape === 'leftovers',
      dishes: mealDishIds(meal).map((id) => {
        const { name, name_hi, prep_mins } = toPlanDish(CAT.dishes.get(id)!);
        const batch = cooking.batches.find((b) => b.dish_id === id)!;
        const first = batch.slots[0] === slot;
        return { id, name, name_hi, mins: prep_mins, quantities: toQty(batch.quantities), both: first && batch.slots.length > 1, reheat: !first };
      }),
      base: base && plan ? {
        id: plan.id, name: plan.name, name_hi: plan.name_hi, quantities: toQty(base.quantities),
        count: plan.id === 'phulka' ? Math.ceil(base.quantities.get('atta')! / ATTA_PER_PHULKA_G - 1e-9) : null,
      } : null,
      sides: sidesOf(meal).map((s) => {
        const id = s.id ?? '';
        const made = COOKED_SIDES.has(id) ? cooking.accompaniments.find((a) => a.slot === slot && a.id === id) : undefined;
        return { id, name: s.name, name_hi: s.name_hi, quantities: made ? toQty(made.quantities) : [] };
      }),
    }];
  });

  const tomorrow = state.week.days[index + 1];
  const soaking = new Map<string, number>();
  if (tomorrow)
    for (const b of cookingOn(state, index + 1, tomorrow).batches)
      if (CAT.dishes.get(b.dish_id)!.soak_overnight)
        for (const [id, qty] of b.quantities) if (isSoaked(id)) soaking.set(id, (soaking.get(id) ?? 0) + qty);
  const { diet, veg_days, members } = state.household;
  return {
    date: day.date, people: members.length, meals, soak: toQty(soaking),
    vegDay: diet !== 'veg' && (veg_days ?? []).includes(weekdayOf(day.date)),
  };
}

/** Any dish a plan can hold, as the screens draw it. */
function dish(id: string): PlanDish | undefined {
  if (id === LEFTOVERS_ID) return LEFTOVERS;
  const d = CAT.dishes.get(id);
  return d ? toPlanDish(d) : undefined;
}

function serve(slot: MealSlot, id: string): Meal {
  const d = CAT.dishes.get(id);
  return (d && oneDishMeals(slot, d, 'phulka')[0]) ?? { shape: 'standalone', slot, dish_id: id };
}

/** Whether a saved plan can still be shown: every dish and base in it exists. */
function isUsable(state: PlanState): boolean {
  try {
    state.week.days.forEach((_, i) => dayDishes(state, i));
    return state.week.days.length === 7 && state.week.days.every((d, i) => d.date === addDays(state.week.week_of, i)) && total(state) >= 0;
  } catch {
    return false;
  }
}

export const plannerSource: PlanSource = {
  makePlan, isUsable, dish, serve, dayDishes, currentDish, getAlternatives, applySwap, skipMeal, restoreMeal, neverSuggest, shuffleDay, soakTonight, cookDay, total,
};

/** For tests: the catalogue the plan is built from. */
export { CAT as catalogue };

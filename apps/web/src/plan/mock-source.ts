/**
 * The mock PlanSource: the design file's rules, over core's Week/Meal shapes. Pure functions only.
 * Kept as the fixture for plan.test.ts; the app uses planner-source.ts.
 */
import type { Meal, MealSlot } from '@mealapp/core';
import {
  LEFTOVERS_ID, MOCK_BASES, MOCK_COSTS, MOCK_DISHES, dinnerMeal, lunchMeal, mockInitialState,
} from './mock-data';
import { mealOf, pickKey, skipKey } from './keys';
import { NO_OG_SUFFIX, WANT_PLAN_DISHES, noOgPlan } from '@/wants/placeholder';
import { catalogue } from './planner-source';
import type { Alternative, ChangeResult, DayDishes, PlanBase, PlanDish, PlanSource, PlanState, SwapSlot } from './types';

// Dishes a household picked ("Want something specific?") are looked up here, but they are never in
// MOCK_DISHES, so swaps, shuffle, "never" and new weeks never suggest them. No-onion-or-garlic
// versions exist wherever the catalogue has that recipe.
const PICKABLE = [...MOCK_DISHES, ...WANT_PLAN_DISHES];
const BY_ID = new Map([...PICKABLE, ...PICKABLE.filter((d) => catalogue.dishes.has(`${d.id}${NO_OG_SUFFIX}`)).map(noOgPlan)].map((d) => [d.id, d]));
const BASES = new Map(Object.values(MOCK_BASES).map((b) => [b.id, b]));
const ORDER = new Map(MOCK_DISHES.map((d, i) => [d.id, i]));


// Same as core's mealDishIds; kept local so the web bundle only takes types from core.
const mealDishIds = (m: Meal): string[] =>
  m.shape === 'thali' ? [m.dal_id, m.sabzi_id] : m.shape === 'leftovers' ? [] : [m.dish_id];

const dish = (id: string | undefined): PlanDish | null => (id ? BY_ID.get(id) ?? null : null);

function soleDish(m: Meal | undefined): PlanDish | null {
  if (!m) return null;
  if (m.shape === 'leftovers') return dish(LEFTOVERS_ID);
  if (m.shape === 'thali') return null;
  return dish(m.dish_id);
}

function dayDishes(state: PlanState, day: number): DayDishes {
  const meals = state.week.days[day]?.meals ?? {};
  const lunch = meals.lunch;
  let dal: PlanDish | null = null;
  let sabzi: PlanDish | null = null;
  let base: PlanBase | null = null;
  if (lunch?.shape === 'thali') {
    dal = dish(lunch.dal_id);
    sabzi = dish(lunch.sabzi_id);
    base = BASES.get(lunch.base_id) ?? null;
  } else if (lunch?.shape === 'plate') {
    const one = dish(lunch.dish_id);
    if (one?.kind === 'dal') dal = one;
    else sabzi = one;
    base = BASES.get(lunch.base_id) ?? null;
  }
  const dn = meals.dinner;
  // core has no "carried forward" flag: a dinner plate of the lunch sabzi is the same batch, eaten twice.
  const carry = dn?.shape === 'plate' && sabzi !== null && dn.dish_id === sabzi.id;
  const papad = dal?.has_curd || sabzi?.has_curd;
  return {
    main: 'lunch',
    themed: true,
    sides: [papad ? { name: 'papad', name_hi: 'पापड़' } : { name: 'dahi', name_hi: 'दही' }, { name: 'salad', name_hi: 'सलाद' }],
    dinner_base: carry ? MOCK_BASES.phulka : null,
    breakfast: soleDish(meals.breakfast),
    dal,
    sabzi,
    base,
    snack: soleDish(meals.snack),
    dinner: carry ? sabzi : soleDish(dn),
    carry,
  };
}

function slotDish(d: DayDishes, slot: SwapSlot): PlanDish | null {
  return d[slot];
}

function total(state: PlanState): number {
  let t = MOCK_COSTS.essentials_paise;
  state.week.days.forEach((_, i) => {
    const d = dayDishes(state, i);
    const off = (m: MealSlot) => state.skipped[skipKey(i, m)] === true;
    if (!off('breakfast') && d.breakfast) t += (d.breakfast.cost_paise ?? 0);
    if (!off('lunch') && (d.dal || d.sabzi)) {
      t += (d.dal?.cost_paise ?? 0) + (d.sabzi?.cost_paise ?? 0) + (d.base?.cost_paise ?? 0) + MOCK_COSTS.lunch_sides_paise;
    }
    if (!off('snack') && d.snack) t += (d.snack.cost_paise ?? 0);
    if (!off('dinner') && d.dinner) t += (d.dinner.cost_paise ?? 0) + (d.carry ? MOCK_COSTS.carry_phulka_paise : 0);
  });
  return t;
}

function used(state: PlanState): Set<string> {
  const u = new Set<string>();
  for (const day of state.week.days) {
    for (const m of Object.values(day.meals)) {
      if (!m) continue;
      if (m.shape === 'leftovers') u.add(LEFTOVERS_ID);
      mealDishIds(m).forEach((id) => u.add(id));
    }
  }
  return u;
}

/** The plan with one slot changed. A carried-forward dinner follows its lunch sabzi. */
function put(state: PlanState, day: number, slot: SwapSlot, id: string): PlanState {
  const d = dayDishes(state, day);
  const days = state.week.days.map((x, i) => {
    if (i !== day) return x;
    const meals = { ...x.meals };
    if (slot === 'breakfast' || slot === 'snack') meals[slot] = { shape: 'standalone', slot, dish_id: id };
    if (slot === 'dal' || slot === 'sabzi') {
      const lunch = lunchMeal(slot === 'dal' ? id : d.dal?.id ?? null, slot === 'sabzi' ? id : d.sabzi?.id ?? null);
      if (lunch) meals.lunch = lunch;
      if (slot === 'sabzi' && d.carry) meals.dinner = dinnerMeal('carry', id);
    }
    if (slot === 'dinner') meals.dinner = dinnerMeal(id, null);
    return { ...x, meals };
  });
  return { ...state, week: { ...state.week, days } };
}

function currentDish(state: PlanState, day: number, slot: SwapSlot): PlanDish | null {
  const d = dayDishes(state, day);
  if (slot === 'dinner' && d.carry && d.sabzi) return { ...d.sabzi, prep_mins: MOCK_COSTS.carry_mins };
  return slotDish(d, slot);
}

/** Best fit: in-season dishes first, then the catalogue's own order. */
const bestFit = (a: Alternative, b: Alternative) =>
  Number(b.dish.in_season) - Number(a.dish.in_season) || (ORDER.get(a.dish.id) ?? 0) - (ORDER.get(b.dish.id) ?? 0);

function getAlternatives(state: PlanState, day: number, slot: SwapSlot): Alternative[] {
  const d = dayDishes(state, day);
  const cur = slotDish(d, slot);
  if (!cur) return [];
  const kind = slot === 'dinner' ? 'dinner' : cur.kind;
  const taken = used(state);
  const paneerElsewhere = state.week.days.some((_, i) => !(i === day && slot === 'sabzi') && dayDishes(state, i).sabzi?.paneer === true);
  const before = total(state);
  return MOCK_DISHES.filter((x) => {
    const rightKind = x.kind === kind || (slot === 'sabzi' && !d.dal && (x.kind === 'dry' || x.kind === 'gravy'));
    return rightKind && x.id !== cur.id && !taken.has(x.id) && !state.never[x.id] && !(paneerElsewhere && x.paneer);
  })
    .map((x) => ({ dish: x, delta_paise: total(put(state, day, slot, x.id)) - before }))
    .sort(bestFit);
}

function applySwap(state: PlanState, day: number, slot: SwapSlot, dishId: string): ChangeResult {
  const picked = BY_ID.get(dishId);
  if (!picked) throw new Error(`Unknown dish ${dishId}`);
  const d = dayDishes(state, day);
  const linked = slot === 'sabzi' && d.carry && !state.skipped[skipKey(day, 'dinner')];
  const leftDrySabzi =
    slot === 'dinner' && d.carry && d.sabzi?.kind === 'dry' && d.base?.rice === true && !state.skipped[skipKey(day, 'lunch')] ? d.sabzi : null;
  const next = put(state, day, slot, dishId);
  return {
    state: { ...next, picks: { ...state.picks, [pickKey(day, slot)]: true } },
    effect: { type: 'swap', slot, dish: picked, linked, leftDrySabzi },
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

function neverSuggest(state: PlanState, day: number, slot: SwapSlot): ChangeResult {
  const d = dayDishes(state, day);
  // "Never" on a carried-forward dinner is about the sabzi itself, so it is replaced at lunch too.
  const at: SwapSlot = slot === 'dinner' && d.carry ? 'sabzi' : slot;
  const removed = slotDish(d, at);
  if (!removed) throw new Error(`Nothing at ${day}:${slot}`);
  const replacement = getAlternatives(state, day, at)[0]?.dish ?? null;
  const next = replacement ? put(state, day, at, replacement.id) : state;
  return {
    state: { ...next, never: { ...state.never, [removed.id]: true } },
    effect: { type: 'never', removed, replacement },
  };
}

const SHUFFLE_SLOTS: readonly SwapSlot[] = ['breakfast', 'dal', 'sabzi', 'snack', 'dinner'];
const SHUFFLE_OFFSET: Record<SwapSlot, number> = { breakfast: 1, dal: 3, sabzi: 3, snack: 1, dinner: 1 };

/** New dishes for the day, except the user's picks, carried-forward and leftovers dinners, and skipped meals. */
function shuffleDay(state: PlanState, day: number): ChangeResult {
  const turn = state.spins + 1;
  const d = dayDishes(state, day);
  const seen = new Set<string>();
  let next = state;
  for (const slot of SHUFFLE_SLOTS) {
    const cur = slotDish(d, slot);
    if (!cur) continue;
    if (slot === 'dinner' && (d.carry || cur.id === LEFTOVERS_ID)) continue;
    if (state.picks[pickKey(day, slot)] || state.skipped[skipKey(day, mealOf(slot))]) continue;
    const c = getAlternatives(state, day, slot).filter((a) => !seen.has(a.dish.id) && a.dish.id !== LEFTOVERS_ID);
    if (c.length === 0) continue;
    const pick = c[(turn * 3 + SHUFFLE_OFFSET[slot]) % c.length]!.dish;
    next = put(next, day, slot, pick.id);
    seen.add(pick.id);
  }
  const keptPicks = Object.keys(state.picks).some((k) => k.startsWith(`${day}:`));
  return { state: { ...next, spins: turn }, effect: { type: 'shuffle', keptPicks } };
}

const SOAKED = new Set(['rajma', 'kala-chana', 'lobia']);

function soakTonight(state: PlanState, day: number): { what: string[]; meals: MealSlot[] } | null {
  if (day + 1 >= state.week.days.length || state.skipped[skipKey(day + 1, 'lunch')]) return null;
  const { dal } = dayDishes(state, day + 1);
  return dal && SOAKED.has(dal.id) ? { what: [dal.name.toLowerCase()], meals: ['lunch'] } : null;
}

export const mockPlanSource: PlanSource = {
  makePlan: (household, weekOf, never = {}) => ({ ...mockInitialState(weekOf), household, never }),
  isUsable: () => true,
  dish: (id) => BY_ID.get(id),
  serve: (slot, id) => ({ ...dinnerMeal(id, null), slot }) as Meal,
  soakTonight,
  dayDishes,
  currentDish,
  getAlternatives,
  applySwap,
  skipMeal,
  restoreMeal,
  neverSuggest,
  shuffleDay,
  cookDay: () => { throw new Error('Not mocked: the cook’s message is tested on the real plan'); },
  total,
};

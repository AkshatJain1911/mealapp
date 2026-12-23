/**
 * Two days trade one meal: a plate dragged from Wednesday onto Monday. The dish moves with everything
 * said about it: eating out, "your pick", one person's extra, what a way of eating changed.
 *
 * Lunch and dinner are planned together (the sabzi carried over, one rice meal, the cooking time), so when
 * trading only one of them would break a day, both meals trade. If neither works, the user's choice still
 * stands, unless it puts meat, fish or egg on a day the household keeps veg.
 */
import { mealDishIds, validateDay, weekdayOf, type Meal } from '@mealapp/core';
import { withPlan, type AppDoc, type MealKey } from '@/store/doc';
import { pickKey } from './keys';
import { broken, slotsOf } from './meal-cards';
import { catalogue, options } from './planner-source';
import { planSource as src } from './source';
import type { MealSlot, PickKey, PlanState } from './types';

export type SwapDays =
  | { ok: true; doc: AppDoc; meals: MealSlot[] }
  /** The day that has to stay veg. */
  | { ok: false; vegDay: number };

/** Whether each dish of a meal is the user's pick. The places differ on a day with no lunch, so by role. */
function picksOf(plan: PlanState, day: number, meal: MealSlot): { dal: boolean; dish: boolean } {
  const at = (s: 'dal' | 'sabzi' | 'breakfast' | 'snack' | 'dinner') => plan.picks[pickKey(day, s)] === true;
  const main = src.dayDishes(plan, day).main === meal;
  if (meal === 'lunch' || main) return { dal: at('dal'), dish: at('sabzi') || (main && meal === 'dinner' && at('dinner')) };
  return { dal: false, dish: at(meal) };
}

function trade(doc: AppDoc, a: number, b: number, meal: MealSlot): AppDoc {
  const plan = doc.week.plan!;
  const other = (d: number) => (d === a ? b : d === b ? a : d);
  /** `${day}:${meal}` keys of this meal change days; the rest stay. */
  const move = <T,>(o: Readonly<Record<string, T>>): Record<string, T> => Object.fromEntries(Object.entries(o).map(([k, v]) => {
    const [d, m] = k.split(':');
    return [m === meal ? `${other(Number(d))}:${m}` : k, v];
  }));
  const ma = plan.week.days[a]!.meals[meal];
  const mb = plan.week.days[b]!.meals[meal];
  const put = (i: number, m: Meal | undefined) => {
    const day = plan.week.days[i]!;
    const meals = { ...day.meals };
    if (m) meals[meal] = m;
    else delete meals[meal];
    return { ...day, meals };
  };
  let next: PlanState = {
    ...plan,
    week: { ...plan.week, days: plan.week.days.map((d, i) => (i === a ? put(a, mb) : i === b ? put(b, ma) : d)) },
    skipped: move(plan.skipped as Record<string, true>),
  };
  const was = { [a]: picksOf(plan, a, meal), [b]: picksOf(plan, b, meal) };
  const picks: Partial<Record<PickKey, true>> = { ...plan.picks };
  const places = (p: PlanState, d: number) => (src.dayDishes(p, d).main === meal || meal === 'lunch' ? (['dal', 'sabzi'] as const) : ([meal] as const));
  for (const d of [a, b]) for (const s of [...places(plan, d), ...(meal === 'dinner' ? (['dinner'] as const) : [])]) delete picks[pickKey(d, s)];
  for (const d of [a, b]) {
    const from = was[other(d)]!;
    const day = src.dayDishes(next, d);
    const at = places(next, d);
    if (at.length === 1) { if (from.dish || from.dal) picks[pickKey(d, at[0])] = true; continue; }
    if (day.dal && day.sabzi) {
      if (from.dal) picks[pickKey(d, 'dal')] = true;
      if (from.dish) picks[pickKey(d, 'sabzi')] = true;
    } else if (from.dal || from.dish) picks[pickKey(d, day.dal ? 'dal' : 'sabzi')] = true;
  }
  next = { ...next, picks };
  const w = doc.week;
  return withPlan({
    ...doc,
    week: {
      ...w, out: move(w.out),
      addons: w.addons.map((x) => { const [d, m] = x.key.split(':'); return m === meal ? { ...x, key: `${other(Number(d))}:${meal}` as MealKey } : x; }),
      way: w.way && { ...w.way, changes: w.way.changes.map((c) => (c.meal === meal ? { ...c, day: other(c.day) } : c)) },
    },
  }, next);
}

const DIET = ['veg_day_violation', 'diet_violation'];

/**
 * "Eating out" can go to a veg day whatever is planned behind it. That dish isn't seen or cooked, but one tap
 * brings it back, so egg, fish or meat there gives way to the best-fitting dish the day allows. Null: none fits.
 */
function vegBehindOut(doc: AppDoc, days: readonly number[]): AppDoc | null {
  let plan = doc.week.plan!;
  const wrong = (d: number) => new Set(validateDay(plan.week.days[d]!, plan.household, catalogue).flatMap((v) => (DIET.includes(v.code) && 'dish_id' in v ? [v.dish_id] : [])));
  for (const d of days) {
    for (const meal of Object.keys(plan.week.days[d]!.meals) as MealSlot[]) {
      const ids = wrong(d);
      if (!mealDishIds(plan.week.days[d]!.meals[meal]!).some((id) => ids.has(id))) continue;
      for (const slot of slotsOf(plan, d, meal)) {
        const id = src.dayDishes(plan, d)[slot]?.id;
        if (!id || !ids.has(id)) continue;
        const [best] = options(plan, d, slot, { costs: false });
        if (!best) return null;
        const { picks } = plan;
        plan = { ...src.applySwap(plan, d, slot, best.dish.id).state, picks };
      }
    }
    if (wrong(d).size) return null;
  }
  return plan === doc.week.plan ? doc : withPlan(doc, plan);
}

export function swapDays(doc: AppDoc, a: number, b: number, meal: MealSlot): SwapDays | null {
  const plan = doc.week.plan;
  const has = (d: number, m: MealSlot) => !!plan?.week.days[d]?.meals[m];
  if (!plan || a === b || !has(a, meal) || !has(b, meal)) return null;
  // What a day already breaks (the planner bends a rule when nothing else fits) isn't held against the swap.
  const before = new Set([...broken(plan, a), ...broken(plan, b)]);
  const fresh = (d: AppDoc) => [a, b].flatMap((i) => broken(d.week.plan!, i)).filter((c) => !before.has(c));
  const vegAt = (d: AppDoc) => [a, b].find((i) => broken(d.week.plan!, i).some((c) => DIET.includes(c)));

  const one = trade(doc, a, b, meal);
  const mate: MealSlot | null = meal === 'lunch' ? 'dinner' : meal === 'dinner' ? 'lunch' : null;
  const both = mate && has(a, mate) && has(b, mate) ? trade(one, a, b, mate) : null;
  const done = (d: AppDoc, meals: MealSlot[]): SwapDays => {
    const settled = vegBehindOut(d, [a, b]);
    return settled ? { ok: true, doc: settled, meals } : { ok: false, vegDay: [a, b].find((i) => plan.household.veg_days?.includes(weekdayOf(plan.week.days[i]!.date))) ?? a };
  };
  if (!fresh(one).length) return done(one, [meal]);
  if (both && !fresh(both).length) return done(both, [meal, mate!]);
  if (vegAt(one) === undefined) return done(one, [meal]);
  if (both && vegAt(both) === undefined) return done(both, [meal, mate!]);
  return { ok: false, vegDay: vegAt(one)! };
}

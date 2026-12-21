import type { Catalogue, Day, Household, Meal, MealSlot, Week } from './types';
import { dietAllows, effectiveDiet } from './types';
import { cerealRegime, riceCapPerDay } from './household';

const SLOT_ORDER: readonly MealSlot[] = ['breakfast', 'lunch', 'dinner'];

export type DayViolation =
  | { code: 'slot_missing'; slot: MealSlot }                 // household plans this slot, day has no meal
  | { code: 'slot_not_planned'; slot: MealSlot }             // day has a meal the household doesn't plan
  | { code: 'slot_mismatch'; slot: MealSlot }                // meals.lunch.slot !== 'lunch'
  | { code: 'unknown_dish'; slot: MealSlot; dish_id: string }
  | { code: 'unknown_base'; slot: MealSlot; base_id: string }
  | { code: 'dish_not_for_slot'; slot: MealSlot; dish_id: string }          // poha at dinner
  | { code: 'diet_violation'; slot: MealSlot; dish_id: string }             // egg dish for a veg household
  | { code: 'veg_day_violation'; slot: MealSlot; dish_id: string }          // chicken on the household's Tuesday
  | { code: 'rice_at_breakfast'; slot: MealSlot }
  | { code: 'base_kind_mismatch'; slot: MealSlot; base_id: string }         // roti meal on a rice base
  | { code: 'texture_shape_mismatch'; slot: MealSlot; dish_id: string }     // dry dish in a rice meal
  | { code: 'base_not_allowed_for_dish'; slot: MealSlot; dish_id: string }  // sambar with roti
  | { code: 'multiple_rice_meals'; slots: MealSlot[] }
  | { code: 'dish_repeated_in_day'; dish_id: string; slots: MealSlot[] };  // cook once ≠ eat the same dish twice

/** Consumes the day's single rice slot: a rice meal, or a rice-based standalone (biryani, curd rice…). */
export function consumesRice(meal: Meal, catalogue: Catalogue): boolean {
  if (meal.shape === 'rice') return true;
  if (meal.shape === 'standalone') return catalogue.dishes.get(meal.dish_id)?.counts_as_rice_meal ?? false;
  return false;
}

function validateMeal(slot: MealSlot, meal: Meal, date: string, household: Household, catalogue: Catalogue): DayViolation[] {
  const out: DayViolation[] = [];
  if (meal.slot !== slot) out.push({ code: 'slot_mismatch', slot });

  const dish = catalogue.dishes.get(meal.dish_id);
  if (!dish) return [...out, { code: 'unknown_dish', slot, dish_id: meal.dish_id }];

  if (!dish.meal_slots.includes(slot)) out.push({ code: 'dish_not_for_slot', slot, dish_id: dish.id });
  if (!dietAllows(household.diet, dish.type)) out.push({ code: 'diet_violation', slot, dish_id: dish.id });
  else if (!dietAllows(effectiveDiet(household, date), dish.type)) out.push({ code: 'veg_day_violation', slot, dish_id: dish.id });
  if (slot === 'breakfast' && consumesRice(meal, catalogue)) out.push({ code: 'rice_at_breakfast', slot });

  if (meal.shape === 'standalone') {
    if (dish.texture !== 'standalone') out.push({ code: 'texture_shape_mismatch', slot, dish_id: dish.id });
    return out;
  }

  // Roti or rice meal: one dish on one base of the matching kind.
  const base = catalogue.bases.get(meal.base_id);
  if (!base) out.push({ code: 'unknown_base', slot, base_id: meal.base_id });
  else if (base.kind !== meal.shape) out.push({ code: 'base_kind_mismatch', slot, base_id: base.id });

  const textureOk = meal.shape === 'rice' ? dish.texture === 'gravy' : dish.texture === 'dry' || dish.texture === 'gravy';
  if (!textureOk) out.push({ code: 'texture_shape_mismatch', slot, dish_id: dish.id });
  else if (!dish.bases.includes(meal.shape)) out.push({ code: 'base_not_allowed_for_dish', slot, dish_id: dish.id });

  return out;
}

/**
 * Validates a whole day. Empty array = valid.
 *
 * Day rules:
 *  - no rice at breakfast, ever
 *  - rice cap by cereal regime: unlimited when rice-led; otherwise at most one rice-consuming meal
 *    (a rice meal, or biryani/pulao/khichdi/curd rice/lemon rice). The rule is about not eating rice
 *    twice, not forcing roti: a pav bhaji or thukpa dinner after a rice lunch is fine.
 *  - on the household's veg days, egg and nonveg households get veg dishes only (no meat, no egg)
 *  - no dish twice in one day. Cook once, eat twice means ONE cooking session a day: dal and sabzi
 *    made together in the morning, the dal to lunch with rice, the sabzi to dinner with roti. Two
 *    different dishes, one session, one batch of each. It never means the same dish at two sittings.
 *
 * How often rice appears *within* the cap (wheat-led households rarely, mixed through the week) is a
 * planner weighting, not a validity rule. See planner.ts.
 */
export function validateDay(day: Day, household: Household, catalogue: Catalogue): DayViolation[] {
  const out: DayViolation[] = [];
  const planned = new Set(household.slots);

  for (const slot of SLOT_ORDER) {
    const meal = day.meals[slot];
    if (planned.has(slot) && !meal) out.push({ code: 'slot_missing', slot });
    if (!meal) continue;
    if (!planned.has(slot)) out.push({ code: 'slot_not_planned', slot });
    out.push(...validateMeal(slot, meal, day.date, household, catalogue));
  }

  const riceSlots = SLOT_ORDER.filter((s) => {
    const m = day.meals[s];
    return m !== undefined && consumesRice(m, catalogue);
  });
  if (riceSlots.length > riceCapPerDay(cerealRegime(household))) out.push({ code: 'multiple_rice_meals', slots: riceSlots });

  const slotsByDish = new Map<string, MealSlot[]>();
  for (const slot of SLOT_ORDER) {
    const m = day.meals[slot];
    if (m) slotsByDish.set(m.dish_id, [...(slotsByDish.get(m.dish_id) ?? []), slot]);
  }
  for (const [dish_id, slots] of slotsByDish) if (slots.length > 1) out.push({ code: 'dish_repeated_in_day', dish_id, slots });

  return out;
}

export type WeekViolation =
  | { code: 'week_of_not_monday'; week_of: string }
  | { code: 'wrong_day_count'; count: number }
  | { code: 'date_out_of_sequence'; index: number; expected: string; actual: string }
  | { code: 'day'; date: string; violations: DayViolation[] };

/** Adds n days to an ISO calendar date. Pure calendar arithmetic; no timezone involved. */
function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function validateWeek(week: Week, household: Household, catalogue: Catalogue): WeekViolation[] {
  const out: WeekViolation[] = [];
  if (new Date(`${week.week_of}T00:00:00Z`).getUTCDay() !== 1) out.push({ code: 'week_of_not_monday', week_of: week.week_of });
  if (week.days.length !== 7) out.push({ code: 'wrong_day_count', count: week.days.length });
  week.days.forEach((day, i) => {
    const expected = addDays(week.week_of, i);
    if (day.date !== expected) out.push({ code: 'date_out_of_sequence', index: i, expected, actual: day.date });
    const v = validateDay(day, household, catalogue);
    if (v.length) out.push({ code: 'day', date: day.date, violations: v });
  });
  return out;
}

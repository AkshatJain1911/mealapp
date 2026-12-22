import { isPulseCourse, type Dish } from '@mealapp/data';
import type { Catalogue, Day, Household, Meal, MealSlot, Week } from './types';
import { SLOT_ORDER, dietAllows, effectiveDiet, mealBaseId, mealDishIds } from './types';
import { cerealRegime, dalNeedsRiceAtLunch, riceCapPerDay } from './household';
import { availableInSeason, seasonOf } from './season';

/**
 * Daily cook-time cap for lunch + dinner, minutes (research: 75–120). One dal (~35) + one sabzi (~20)
 * + rotis (~20) fills most of it, which is why a day has one main session plus something short.
 * Breakfast and the evening snack are separate short jobs and are not counted.
 */
export const COOK_MINS_CAP = 120;
/** A dinner cooked fresh after a thali lunch must be a quick job: khichdi, bhurji, dosa, curd rice. */
export const QUICK_DINNER_MINS = 40;

export type DayViolation =
  | { code: 'slot_missing'; slot: MealSlot }                 // household plans this slot, day has no meal
  | { code: 'slot_not_planned'; slot: MealSlot }             // day has a meal the household doesn't plan
  | { code: 'slot_mismatch'; slot: MealSlot }                // meals.lunch.slot !== 'lunch'
  | { code: 'unknown_dish'; slot: MealSlot; dish_id: string }
  | { code: 'unknown_base'; slot: MealSlot; base_id: string }
  | { code: 'dish_not_for_slot'; slot: MealSlot; dish_id: string }          // poha at dinner
  | { code: 'diet_violation'; slot: MealSlot; dish_id: string }             // egg dish for a veg household
  | { code: 'veg_day_violation'; slot: MealSlot; dish_id: string }          // chicken on the household's Tuesday
  | { code: 'out_of_season'; slot: MealSlot; dish_id: string }              // sarson ka saag in June: no sarson to buy
  | { code: 'rice_at_breakfast'; slot: MealSlot }
  | { code: 'base_kind_mismatch'; slot: MealSlot; base_id: string }         // a thali on puri
  | { code: 'course_mismatch'; slot: MealSlot; dish_id: string }            // two sabzis, or a sabzi in the dal place
  | { code: 'texture_shape_mismatch'; slot: MealSlot; dish_id: string }     // dry dish on rice, gravy as standalone
  | { code: 'base_not_allowed_for_dish'; slot: MealSlot; dish_id: string }  // rajma with phulka, sambar with roti
  | { code: 'multiple_rice_meals'; slots: MealSlot[] }
  | { code: 'multiple_thalis'; slots: MealSlot[] }
  | { code: 'multiple_dals'; dish_ids: string[] }                           // one wet pulse dish (dal or legume curry) a day
  | { code: 'dinner_not_quick'; dish_id: string; prep_mins: number }        // fresh dinner after a thali
  | { code: 'second_sabzi'; dish_id: string }                               // a second vegetable sabzi after a thali
  | { code: 'dry_sabzi_not_carried'; dish_id: string }                      // rice lunch with a dry sabzi, and dinner isn't that sabzi on roti
  | { code: 'dal_at_roti_lunch'; dish_id: string }                          // dal at a lunch without rice, in the mixed belt (Delhi/UP habit)
  | { code: 'cook_time_exceeded'; minutes: number }
  | { code: 'dish_repeated_in_day'; dish_id: string; slots: MealSlot[] }   // only a carried-forward sabzi may repeat
  | { code: 'vegetable_repeated_in_day'; family: string; dish_ids: string[] }; // patta gobhi at lunch, gobhi paratha at dinner

/** A plain vegetable sabzi (not paneer, soya, egg, meat or fish): at most one a day, at the thali. */
export const isVegetableSabzi = (d: Dish): boolean =>
  d.course === 'sabzi' && d.type === 'veg' && !d.ingredients.some((x) => x.ingredient_id === 'paneer' || x.ingredient_id === 'soya-chunks');

/** A vegetable counts as what leads a dish only when it is a real part of the plate, not a garnish. */
const LEAD_VEG_MIN_G = 40;

/**
 * The vegetable family that leads a dish: its largest vegetable by recipe weight, if ≥ LEAD_VEG_MIN_G,
 * mapped to its family (phool gobhi and patta gobhi are both "gobhi"). Aloo gobi is led by gobhi,
 * jeera aloo by aloo, palak paneer by saag. Dishes with no substantial vegetable have none.
 */
export function leadVegetableFamily(d: Dish, catalogue: Catalogue): string | undefined {
  let best: { id: string; family: string; qty: number } | undefined;
  for (const x of d.ingredients) {
    const i = catalogue.ingredients.get(x.ingredient_id);
    if (i?.food_group !== 'vegetable' || x.qty_per_serving < LEAD_VEG_MIN_G) continue;
    if (!best || x.qty_per_serving > best.qty) best = { id: i.id, family: i.family ?? i.id, qty: x.qty_per_serving };
  }
  return best?.family;
}

/** Uses the day's rice: a thali or plate on rice, or a rice-based standalone (biryani, khichdi, curd rice…). */
export function consumesRice(meal: Meal, catalogue: Catalogue): boolean {
  if (meal.shape === 'standalone') return catalogue.dishes.get(meal.dish_id)?.counts_as_rice_meal ?? false;
  const baseId = mealBaseId(meal);
  return baseId !== undefined && catalogue.bases.get(baseId)?.kind === 'rice';
}

/**
 * Dinner is the lunch sabzi carried forward with a fresh base: no second batch is cooked. The lunch is a
 * thali (its sabzi) or a sabzi on roti (a roti lunch has no dal). validateDay allows only a sabzi to carry.
 */
export function isCarriedForward(day: Day, slot: MealSlot): boolean {
  const lunch = day.meals.lunch;
  const m = day.meals[slot];
  if (slot !== 'dinner' || m?.shape !== 'plate') return false;
  return (lunch?.shape === 'thali' && lunch.sabzi_id === m.dish_id) || (lunch?.shape === 'plate' && lunch.dish_id === m.dish_id);
}

/**
 * Lunch was the day's main cooking session: a thali, or a sabzi on roti (a lunch without rice carries no
 * dal). Dinner after it is the sabzi carried forward, one quick dish that is not a second vegetable
 * sabzi, or leftovers. After a sabzi-on-roti lunch that quick dish may be a dal with roti.
 */
export function lunchIsMainSession(day: Day, catalogue: Catalogue): boolean {
  const lunch = day.meals.lunch;
  return lunch?.shape === 'thali' || (lunch?.shape === 'plate' && catalogue.dishes.get(lunch.dish_id)?.course === 'sabzi');
}

/**
 * Minutes of cooking for lunch + dinner: every distinct dish once (a carried-forward sabzi is not cooked
 * again), plus a fresh base at each sitting (rotis and rice are made fresh). Leftovers cost nothing.
 */
export function cookMinutes(day: Day, catalogue: Catalogue): number {
  let mins = 0;
  const cooked = new Set<string>();
  for (const slot of ['lunch', 'dinner'] as const) {
    const m = day.meals[slot];
    if (!m) continue;
    for (const id of mealDishIds(m)) {
      if (cooked.has(id)) continue;
      cooked.add(id);
      mins += catalogue.dishes.get(id)?.prep_mins ?? 0;
    }
    const baseId = mealBaseId(m);
    if (baseId) mins += catalogue.bases.get(baseId)?.prep_mins ?? 0;
  }
  return mins;
}

function validateMeal(slot: MealSlot, meal: Meal, date: string, household: Household, catalogue: Catalogue): DayViolation[] {
  const out: DayViolation[] = [];
  if (meal.slot !== slot) out.push({ code: 'slot_mismatch', slot });
  if (meal.shape === 'leftovers') return out;

  for (const id of mealDishIds(meal)) {
    const dish = catalogue.dishes.get(id);
    if (!dish) { out.push({ code: 'unknown_dish', slot, dish_id: id }); continue; }
    if (!dish.meal_slots.includes(slot)) out.push({ code: 'dish_not_for_slot', slot, dish_id: id });
    if (!dietAllows(household.diet, dish.type)) out.push({ code: 'diet_violation', slot, dish_id: id });
    else if (!dietAllows(effectiveDiet(household, date), dish.type)) out.push({ code: 'veg_day_violation', slot, dish_id: id });
    if (!availableInSeason(dish, seasonOf(date), catalogue)) out.push({ code: 'out_of_season', slot, dish_id: id });
  }
  if (out.some((v) => v.code === 'unknown_dish')) return out;
  if (slot === 'breakfast' && consumesRice(meal, catalogue)) out.push({ code: 'rice_at_breakfast', slot });

  if (meal.shape === 'standalone') {
    if (catalogue.dishes.get(meal.dish_id)!.texture !== 'standalone') out.push({ code: 'texture_shape_mismatch', slot, dish_id: meal.dish_id });
    return out;
  }

  const base = catalogue.bases.get(meal.base_id);
  if (!base) return [...out, { code: 'unknown_base', slot, base_id: meal.base_id }];

  if (meal.shape === 'plate') {
    const dish = catalogue.dishes.get(meal.dish_id)!;
    if (dish.texture === 'standalone' || (base.kind === 'rice' && dish.texture !== 'gravy'))
      out.push({ code: 'texture_shape_mismatch', slot, dish_id: dish.id });
    else if (!dish.bases.includes(base.kind)) out.push({ code: 'base_not_allowed_for_dish', slot, dish_id: dish.id });
    return out;
  }

  // Thali: one wet pulse dish (a dal or a legume curry) + one sabzi on one roti or rice base. The pulse
  // dish decides the base; a dry sabzi goes with either, a gravy sabzi must itself suit the base (no
  // macher jhol with roti).
  const dal = catalogue.dishes.get(meal.dal_id)!;
  const sabzi = catalogue.dishes.get(meal.sabzi_id)!;
  if (base.kind !== 'roti' && base.kind !== 'rice') out.push({ code: 'base_kind_mismatch', slot, base_id: base.id });
  if (!isPulseCourse(dal.course)) out.push({ code: 'course_mismatch', slot, dish_id: dal.id });
  if (sabzi.course !== 'sabzi') out.push({ code: 'course_mismatch', slot, dish_id: sabzi.id });
  if (isPulseCourse(dal.course) && !dal.bases.includes(base.kind)) out.push({ code: 'base_not_allowed_for_dish', slot, dish_id: dal.id });
  if (sabzi.texture === 'gravy' && !sabzi.bases.includes(base.kind)) out.push({ code: 'base_not_allowed_for_dish', slot, dish_id: sabzi.id });
  return out;
}

/**
 * Validates a whole day. Empty array = valid.
 *
 * Day rules:
 *  - no rice at breakfast, ever
 *  - rice cap by cereal regime: unlimited when rice-led; otherwise at most one rice meal (a thali or
 *    plate on rice, or biryani/pulao/khichdi/curd rice). Pav bhaji after a rice lunch is fine.
 *  - on the household's veg days, egg and nonveg households get veg dishes only (no meat, no egg)
 *  - one main cooking session a day: at most one thali and one wet pulse dish (dal or legume curry).
 *    A thali or sabzi-on-roti lunch is followed by its sabzi carried forward, or by one fresh quick dish
 *    (≤ QUICK_DINNER_MINS) that is not a second vegetable sabzi (khichdi, bhurji, dosa, curd rice; dal
 *    with roti after a roti lunch), or by leftovers. Never dal, two sabzis and a separate dinner dish.
 *  - no dal at a lunch without rice (founder rule): a roti lunch is sabzi + phulka. Legume curries
 *    (rajma, chole) are not dals, so chole-puri is fine. Dal with roti at dinner is allowed.
 *  - lunch + dinner cooking fits COOK_MINS_CAP
 *  - no dish twice in a day, except the thali sabzi carried forward to dinner
 *  - no vegetable family leading two dishes in a day (patta gobhi, then gobhi paratha). Snacks aside.
 *  - a dry sabzi at a rice thali lunch carries forward to dinner: dry sabzi is roti food, so at a
 *    dal-chawal lunch it is really cooked for the evening rotis. Dinner is that sabzi (on roti, since a
 *    dry dish never goes on rice) or the leftovers night, which eats it. Not in rice-led households,
 *    where poriyal or thoran with rice is the meal itself.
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
  if (out.some((v) => v.code === 'unknown_dish' || v.code === 'unknown_base')) return out;

  const present = SLOT_ORDER.filter((s) => day.meals[s] !== undefined);
  const riceSlots = present.filter((s) => consumesRice(day.meals[s]!, catalogue));
  if (riceSlots.length > riceCapPerDay(cerealRegime(household))) out.push({ code: 'multiple_rice_meals', slots: riceSlots });

  const thaliSlots = present.filter((s) => day.meals[s]!.shape === 'thali');
  if (thaliSlots.length > 1) out.push({ code: 'multiple_thalis', slots: thaliSlots });

  const slotsByDish = new Map<string, MealSlot[]>();
  // Only a sabzi carries forward, never a dal or a legume curry: those count as cooked twice.
  const carried = (slot: MealSlot) => isCarriedForward(day, slot) &&
    catalogue.dishes.get((day.meals[slot] as { dish_id: string }).dish_id)!.course === 'sabzi';
  for (const slot of present) {
    if (carried(slot)) continue;
    for (const id of mealDishIds(day.meals[slot]!)) slotsByDish.set(id, [...(slotsByDish.get(id) ?? []), slot]);
  }
  for (const [dish_id, slots] of slotsByDish) if (slots.length > 1) out.push({ code: 'dish_repeated_in_day', dish_id, slots });

  const byFamily = new Map<string, string[]>();
  for (const [id, slots] of slotsByDish) {
    if (slots.every((s) => s === 'snack')) continue;
    const fam = leadVegetableFamily(catalogue.dishes.get(id)!, catalogue);
    if (fam) byFamily.set(fam, [...(byFamily.get(fam) ?? []), id]);
  }
  for (const [family, dish_ids] of byFamily) if (dish_ids.length > 1) out.push({ code: 'vegetable_repeated_in_day', family, dish_ids });

  const dals = [...slotsByDish.keys()].filter((id) => isPulseCourse(catalogue.dishes.get(id)!.course));
  if (dals.length > 1) out.push({ code: 'multiple_dals', dish_ids: dals });

  const dinner = day.meals.dinner;
  if (lunchIsMainSession(day, catalogue) && dinner && dinner.shape !== 'leftovers' && !carried('dinner')) {
    for (const id of mealDishIds(dinner)) {
      const d = catalogue.dishes.get(id)!;
      if (d.prep_mins > QUICK_DINNER_MINS) out.push({ code: 'dinner_not_quick', dish_id: id, prep_mins: d.prep_mins });
      if (isVegetableSabzi(d)) out.push({ code: 'second_sabzi', dish_id: id });
    }
  }

  const lunch = day.meals.lunch;
  if (lunch && lunch.shape !== 'leftovers' && !consumesRice(lunch, catalogue) && dalNeedsRiceAtLunch(cerealRegime(household)))
    for (const id of mealDishIds(lunch))
      if (catalogue.dishes.get(id)!.course === 'dal') out.push({ code: 'dal_at_roti_lunch', dish_id: id });

  if (lunch?.shape === 'thali' && dinner && dinner.shape !== 'leftovers' && cerealRegime(household) !== 'rice_led' &&
    catalogue.bases.get(lunch.base_id)?.kind === 'rice' && catalogue.dishes.get(lunch.sabzi_id)!.texture === 'dry' &&
    !isCarriedForward(day, 'dinner')) out.push({ code: 'dry_sabzi_not_carried', dish_id: lunch.sabzi_id });

  const minutes = cookMinutes(day, catalogue);
  if (minutes > COOK_MINS_CAP) out.push({ code: 'cook_time_exceeded', minutes });

  return out;
}

export type WeekViolation =
  | { code: 'week_of_not_monday'; week_of: string }
  | { code: 'wrong_day_count'; count: number }
  | { code: 'date_out_of_sequence'; index: number; expected: string; actual: string }
  | { code: 'day'; date: string; violations: DayViolation[] };

/** Adds n days to an ISO calendar date. Pure calendar arithmetic; no timezone involved. */
export function addDays(iso: string, n: number): string {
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

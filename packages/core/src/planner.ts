import { isPulseCourse, type Dish, type Kitchen } from '@mealapp/data';
import type { Catalogue, Day, Diet, FoodRegion, Household, Meal, MealSlot, Theme, Week, Weekday } from './types';
import { CUISINE_REGIONS, SLOT_ORDER, dietAllows, effectiveDiet, mealBaseId, mealDishIds, weekdayOf } from './types';
import {
  RICE_MEALS_PER_WEEK, cerealRegime, cuisineFit, dalNeedsRiceAtLunch, householdBudgetWeeklyPaise, lightSlot, mainSlot, nonvegSittingsPerWeek, riceMealsPerWeek,
} from './household';
import { QUICK_DINNER_MINS, addDays, consumesRice, isCarriedForward, validateDay, validateWeek } from './validate';
import {
  PORTION, PULSE_MEASURED_G_PER_DAY, accompanimentsFor, cookingFor, groceryList, perUnitCostPaise, perUnitRecipe, primaryGroup, pulseGramsPerAdultDay,
  type DayCooking, type GroceryList,
} from './quantities';
import { leftoversDayFor, themeFor, themeMatches, themeServable, themeSlots } from './themes';
import { availableInSeason, seasonFit, seasonOf } from './season';

// ─── Rules and tunables (reasoned, not measured: see ASSUMPTIONS) ─────────────────────────────

/** A sabzi may not recur within this many days after it was served (4-day cycle). */
export const SABZI_GAP_DAYS = 3;
/**
 * The same dal (or legume curry) is not cooked again within this many days: two clear days between
 * repeats, so dal tadka on Monday comes back Thursday at the earliest. Alongside MAX_DAYS_PER_DISH, and
 * relaxed with it.
 */
export const DAL_GAP_DAYS = 2;
/**
 * A breakfast is effortful when it takes at least this long, base included: stuffed parathas, puri-aloo,
 * masala dosa. Quicker ones (poha, upma, chilla, omelette) are weekday food; weekends get the effortful ones.
 */
export const EFFORTFUL_BREAKFAST_MINS = 35;
/** Variety: a dish is cooked on at most this many days a week, relaxed only when nothing else fits. */
export const MAX_DAYS_PER_DISH = 2;
/** Paneer is a treat: at most this many sittings a week, across all paneer dishes. */
export const PANEER_SITTINGS_PER_WEEK = 1;
/**
 * Paneer is a vegetarian household's primary protein: veg and egg households get one sitting a week
 * (when their pool has a paneer dish), pulled in like the non-veg minimum. Never more than the cap.
 */
export const paneerSittingsMin = (h: Pick<Household, 'diet'>): number => (h.diet === 'nonveg' ? 0 : 1);
/**
 * Rich dishes (rajma, chole, paneer gravies, soya, biryani, pav bhaji) at lunch and dinner: at most this
 * many a week, at most one a day, steered away from consecutive days, and with one kept in reserve
 * for each weekend-special day still to come.
 */
export const HEAVY_DISHES_PER_WEEK = 3;
/**
 * Variety across ALL slots: a pulse family (toor, moong, masoor, chana, urad, rajma…) or a non-staple
 * grain (poha, rava, sattu…) appears in at most this many sittings a week, breakfast and snacks
 * included. Moong dal at lunch, moong khichdi and a moong chilla are three moong sittings; kanda poha
 * and two poha chivdas are three poha. Atta, rice and idli batter are everyday staples and exempt.
 * Relaxed only when nothing else fits, with a warning.
 */
export const VARIETY_SITTINGS_PER_WEEK = 2;
/** A pulse or grain counts toward a dish's variety when it is a real part of it, not a garnish. */
const VARIETY_MIN_G = 15;
/**
 * Arhar/toor is the default everyday dal; moong, masoor, chana and urad rotate underneath it. In a
 * rice-led household it is exempt from the variety cap: sambar and rasam (both toor) are eaten most
 * days in the South, and capping them leaves four dal-less days a week.
 */
export const EVERYDAY_DAL = 'toor-dal';

/** Each snack at most this many days a week, and never two days running. */
export const SNACK_DAYS_PER_WEEK = 2;
/**
 * Each snack form (chaat, drink, roasted, fruit, steamed, namkeen) at most this many days a week and
 * never two days running, so the week rotates chaas, chana, makhana, fruit, dhokla and chivda rather
 * than four chaats. Relaxed only when the household's snack pool is too small.
 */
export const SNACK_FORM_DAYS_PER_WEEK = 2;

/**
 * The pace above which pulses outside the thali are steered down: 3 g under the NNMB 45 g ceiling (the
 * measured range is HCES 25 g to NNMB 45 g per adult per day). A controller that reacts only at the
 * ceiling lets weeks pile up on it (relaxed North summer weeks with snacks averaged 45.2 g). Typical
 * weeks run ~39 g, so a 42 g trigger engages only on weeks that drift, and never touches the thali's dal.
 */
const PULSE_STEER_G_PER_DAY = PULSE_MEASURED_G_PER_DAY.nnmb - 3;

const TOP_K_MAIN = 40;
const TOP_K_LIGHT = 30;
/** Meat and fish get their own places: on a household's one non-veg day they outscore everything, and a shortlist of only them has no veg meal to put beside the one sitting allowed. */
const TOP_K_NONVEG = 12;
/**
 * The budget is a CEILING, never a target. The planner never picks dishes to use budget up. Only if
 * the natural week costs more than the ceiling does it lean cheaper, through these tilts, in order.
 */
const CHEAPER_TILTS = [-0.5, -1, -1.5];
const COST_TERM_CLAMP = 1;

const W = {
  noise: 1.0,            // random preference per dish, for variety between seeds
  repeat: 0.8,           // per earlier day this dish was cooked this week
  nonvegUrgency: 2.0,    // pulls non-veg in while the household is below its weekly minimum
  // Added on the last day the week can take it (Sunday, or the last day that isn't a veg day): it beats the
  // day's theme and the weekend's signature special. Without it Saturday-only households got meat in 4
  // weeks of 10, and Punjabi ones with no veg days in 3 winter weeks of 8.
  nonvegLastChance: 7.0,
  riceUrgency: 2.0,      // pulls rice in while below the region's weekly rice target
  riceAfterRice: -1.5,   // rice the day after a rice day: spread the week's rice meals out
  paneerUrgency: 2.0,    // pulls paneer in while a veg household is below its one sitting
  flatbreadRepeat: -0.8, // per earlier paratha/thepla meal this week, so breakfast is not paratha most days
  pulseSpecial: 2.0,      // a weekend special built on a home pulse dish (rajma-chawal, chole), until one is planned
  signature: 4.0,        // the cuisine's signature special (rajma-chawal), until one special day has it
  everydayDal: 1.0,      // a toor dal at the thali
  // A dal that only goes on rice (kadhi), at a rice thali in a 2–3 rice-meal week on the relaxed rule.
  // There toor rides on roti any day, so a scarce rice lunch (Monday's dal-chawal included) is the
  // rice-only dal's one chance. Kadhi-chawal is a North staple; without this Punjab weeks never had it.
  // Mixed weeks (3–5 rice) reach kadhi through dalRotation alone; the bonus there put it in every week.
  riceOnlyDal: 1.0,
  // A dal not yet cooked this week at the thali (toor until it has its two sittings, so it keeps its
  // share): rotate the variety under toor (moong, masoor, kadhi, chana with lauki) rather than settling
  // on whichever two score best. Without it kadhi-chawal, a
  // canonical North Indian rice lunch, came up about one week in six.
  dalRotation: 0.8,
  // A dal or legume curry at lunch, in mixed and rice-led households. Dal is near-daily (measured pulse
  // intake) and a lunch without rice can't carry it, so a rice thali with dal beats sabzi + phulka.
  pulseAtLunch: 1.0,
  // Every region: per dal-portion of pulses an option carries (pairings included) outside the thali,
  // while the week is at or above PULSE_STEER_G_PER_DAY. The thali's dal is the constant; what gives
  // way is the third sambar of the day (idli-sambar at breakfast and dinner), chilla and chana at chai time.
  // Without it South weeks ran ~55–62 g against the measured 25–45 g.
  pulseAhead: 3,
  weekendBreakfast: 1.5, // Sat/Sun: up for an effortful breakfast, down for a quick one
  weekdayEffort: -1.0,   // Mon–Fri: an effortful breakfast, so the weekend keeps them
  theme: 3.0,            // a meal carrying the day's theme, in the theme's slot
  notThali: -2.5,        // a main meal that is not a thali, unless the theme asks for it
  carryForward: 0.4,     // dinner from the lunch sabzi: what real households do
  lightDinner: 0.6,      // a fresh dinner that is light (and the opposite for heavy)
  heavyAfterHeavy: -2.0, // rich dish the day after a rich dish
  season: 0.8,           // × seasonFit: up in season, down out of it, never excluded
  kitchenFeatured: 0.5,  // the regional kitchen this day rotates to
  kitchenRepeat: -0.5,   // a kitchen served yesterday
  cuisineFit: 1.5,       // × cuisineFit: a kitchen the household chose, and against the region's others
  // Weeks of 2–3 rice meals (wheat-led): rice once the weekly minimum is
  // met, on a meal that isn't the day's theme. Keeps the last rice meal for rajma-chawal at the weekend
  // rather than an ordinary Friday.
  riceBeyondTarget: -0.8,
  region: {
    wheat_led: { riceDinner: -0.5, roti: 0 },
    // Mixed: the day's one rice meal belongs at lunch, where it carries the dal.
    mixed: { riceDinner: -1.0, roti: 0 },
    rice_led: { riceDinner: 0, roti: -1.5 },
  } satisfies Record<FoodRegion, Record<string, number>>,
};

// ─── Result ───────────────────────────────────────────────────────────────────────────────────

export interface BudgetOutcome {
  ceiling_paise: number;
  total_paise: number;                // ESTIMATE until a provider quote returns
  status: 'within_budget' | 'over_budget';
  /** Ceiling − total when within budget: a good result, shown as savings. 0 when over. */
  under_budget_paise: number;
  /** Total − ceiling when even the cheapest valid week is over. 0 when within. */
  over_budget_paise: number;
}

export type PlanWarning =
  | { code: 'thin_pool'; slot: MealSlot; dishes: number }                    // fewer than 3 dishes fit this slot
  | { code: 'repeat_cap_relaxed'; date: string; dish_ids: string[]; slots: MealSlot[] }    // pool too thin for the variety cap or the dal gap
  | { code: 'variety_cap_relaxed'; date: string; families: string[]; slots: MealSlot[] }   // a pulse or grain past twice a week
  | { code: 'nonveg_below_default'; planned: number; default_min: number }   // not enough non-veg days or options
  | { code: 'paneer_below_default'; planned: number; default_min: number }
  | { code: 'rice_below_target'; planned: number; target_min: number }
  | { code: 'pulse_below_measured'; g_per_adult_day: number; measured_min: number }  // under the lower (HCES) measured intake
  | { code: 'theme_unmet'; date: string; theme: Theme };                      // no valid meal carried the theme

/** Day-before prep: shown on the evening before, which is how a cook is actually instructed. */
export interface PrepNote {
  evening_of: string;         // the date the prep happens (the day before; the first day's falls on the evening before the week)
  for_date: string;
  slot: MealSlot;
  dish_id: string;
  action: 'soak';
}

/** The weekly no-plan sitting: nothing ordered. Suggestions use only what the week already buys. */
export interface LeftoversNote {
  date: string;
  slot: MealSlot;
  suggestion_ids: string[];
}

export interface PlanResult {
  week: Week;
  cooking: DayCooking[];
  grocery: GroceryList;
  budget: BudgetOutcome;
  region: FoodRegion;
  /**
   * Checked against measured consumption. Pulse grams are the primary measure of dal, not sittings.
   * Only planned meals count, so it is comparable with measured intake when lunch and dinner are planned.
   */
  intake: { pulse_g_per_adult_day: number };
  prep: PrepNote[];
  leftovers: LeftoversNote[];
  warnings: PlanWarning[];
}

export interface PlanOptions {
  week_of: string;            // the first of the 7 days, IST; any weekday
  seed?: number;
  /** One-off theme changes for this week, on top of the household's own. */
  themes?: Partial<Record<Weekday, Theme | null>>;
  /**
   * Days the household is expected to eat out. They are planned all the same, so a meal can be cooked
   * after all, but never get what the week has only once or twice: meat, fish and paneer go to days that cook.
   */
  away_days?: readonly Weekday[];
}

// ─── Pool and options ─────────────────────────────────────────────────────────────────────────

/** Diet (household-level) and cuisine filter. Pan-India dishes are always in. Veg days filter per day. */
export function dishPool(h: Household, cat: Catalogue): Dish[] {
  const regions = new Set(h.cuisines.flatMap((c) => CUISINE_REGIONS[c]));
  return [...cat.dishes.values()].filter(
    (d) => dietAllows(h.diet, d.type) &&
      (h.cuisines.length === 0 || d.regions.includes('pan_indian') || d.regions.some((r) => regions.has(r))),
  );
}

interface Option {
  meal: Meal;
  dishes: Dish[];             // dal first for a thali
  cost: number;               // per large adult, paise (float; scoring only)
  score: number;
  rice: boolean;
  carried: boolean;           // dinner from the lunch sabzi
}

const isVegSabzi = (d: Dish, cat: Catalogue) => d.course === 'sabzi' && primaryGroup(d, cat) === 'vegetable';
/**
 * The pulse and grain families a dish uses, for the weekly variety cap: every pulse or non-staple
 * cereal that is a real part of it (≥ VARIETY_MIN_G, or any piece-counted item like pav), by family.
 */
export function varietiesOf(d: Dish, cat: Catalogue): string[] {
  const out = new Set<string>();
  for (const x of d.ingredients) {
    const i = cat.ingredients.get(x.ingredient_id);
    if (!i || i.everyday_staple || (i.food_group !== 'pulse' && i.food_group !== 'cereal')) continue;
    if (i.base_unit !== 'piece' && x.qty_per_serving < VARIETY_MIN_G) continue;
    out.add(i.family ?? i.id);
  }
  return [...out];
}

const isPaneer = (d: Dish) => d.ingredients.some((x) => x.ingredient_id === 'paneer');
/** Parathas and thepla: an atta flatbread that is the whole meal. */
const isFlatbread = (d: Dish) => d.texture === 'standalone' && d.ingredients.some((x) => x.ingredient_id === 'atta' && x.qty_per_serving >= 50);

/** Deterministic randomness. */
function hash(seed: number, ...parts: (string | number)[]): number {
  let h = 2166136261 ^ seed;
  for (const ch of parts.join('|')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

// ─── Building a week ──────────────────────────────────────────────────────────────────────────

/** Weekly running state: the caps and rotations that span days. */
class WeekState {
  daysCooked = new Map<string, number>();
  sabziLastDay = new Map<string, number>();
  dalLastDay = new Map<string, number>();
  snackDays = new Map<string, number>();
  lastSnack: string | null = null;
  snackFormDays = new Map<string, number>();
  lastSnackForm: string | null = null;
  lastRiceDay = -99;
  nonvegSittings = 0;
  paneerSittings = 0;
  heavyDishes = 0;
  lastHeavyDay = -99;
  riceMeals = 0;
  pulseSpecials = 0;
  signatures = 0;
  varietySittings = new Map<string, number>();
  flatbreadMeals = 0;
  pulseG = 0;                 // pulses eaten so far this week, per large adult
  yesterdayKitchens = new Set<Kitchen>();
}

function buildWeek(h: Household, cat: Catalogue, pool: readonly Dish[], opts: PlanOptions, seed: number, tilt: number) {
  const region = cerealRegime(h);
  const strictDalLunch = dalNeedsRiceAtLunch(h);
  const rw = W.region[region];
  const riceTarget = riceMealsPerWeek(h);
  /** A 2–3 rice-meal week (wheat-led): its rice is spread out and kept for the themes (dal-chawal, one-pot, rajma). */
  const fewRice = riceTarget.max <= RICE_MEALS_PER_WEEK.wheat_led.max;
  const nonvegTarget = nonvegSittingsPerWeek(h);
  const paneerMin = pool.some(isPaneer) ? paneerSittingsMin(h) : 0;
  const pulseCache = new Map<string, number>();
  const pulseOf = (d: Dish) => {
    let g = pulseCache.get(d.id);
    if (g === undefined) pulseCache.set(d.id, (g = perUnitRecipe(d, cat).filter((x) => cat.ingredients.get(x.ingredient_id)?.food_group === 'pulse').reduce((t, x) => t + x.qty_per_serving, 0)));
    return g;
  };
  /** Pulses a meal puts on the plate, per large adult: its dishes plus pairings (idli's sambar, chutney). */
  const mealPulse = (meal: Meal, ds: readonly Dish[]) => ds.reduce((t, d) => t + pulseOf(d), 0) +
    accompanimentsFor(meal, cat).reduce((t, a) => t + (cat.accompaniments.get(a)?.ingredients ?? [])
      .filter((x) => cat.ingredients.get(x.ingredient_id)?.food_group === 'pulse').reduce((u, x) => u + x.qty_per_serving, 0), 0);
  const varietyCache = new Map<string, string[]>();
  const varieties = (d: Dish) => {
    let v = varietyCache.get(d.id);
    if (!v) varietyCache.set(d.id, (v = varietiesOf(d, cat)));
    return v;
  };
  /** Varieties an option adds this week: none for a carried-forward sabzi (no second batch). */
  const uncapped = region === 'rice_led' ? EVERYDAY_DAL : null;
  const optionVarieties = (o: Option) => (o.carried ? [] : [...new Set(o.dishes.flatMap(varieties))].filter((v) => v !== uncapped));
  // The signature special (rajma) only goes on rice, so a rice meal is kept back for it on weekdays.
  const signatureDishes = pool.filter((d) => d.tags.includes('signature'));
  const signatureNeedsRice = signatureDishes.length > 0 && signatureDishes.every((d) => d.bases.length > 0 && d.bases.every((b) => b === 'rice'));
  const main = mainSlot(h);
  const light = lightSlot(h);
  const leftoversDay = leftoversDayFor(h);
  const isAway = (d: Weekday) => opts.away_days?.includes(d) === true;
  const baseList = [...cat.bases.values()];
  const st = new WeekState();
  const days: Day[] = [];
  const warnings: PlanWarning[] = [];

  // Kitchen rotation: each day features a different regional kitchen from those the pool offers.
  const kitchenCounts = new Map<Kitchen, number>();
  for (const d of pool) if (d.kitchen && d.meal_slots.some((s) => s === 'lunch' || s === 'dinner')) kitchenCounts.set(d.kitchen, (kitchenCounts.get(d.kitchen) ?? 0) + 1);
  // A household that chose kitchens rotates only among those.
  const kitchens = [...kitchenCounts].filter(([k, n]) => n >= 2 && (!h.kitchens || h.kitchens.includes(k))).map(([k]) => k).sort();
  const kOffset = Math.floor(hash(seed, 'kitchen') * Math.max(1, kitchens.length));

  for (let di = 0; di < 7; di++) {
    const date = addDays(opts.week_of, di);
    const weekday = weekdayOf(date);
    const diet: Diet = effectiveDiet(h, date);
    const wanted = themeFor(weekday, h, opts.themes);
    // A theme the household's pool cannot serve (stuffed paratha for a South Indian kitchen) drops out.
    const theme = wanted && themeServable(wanted, pool, cat) ? wanted : null;
    const tSlots = theme ? themeSlots(theme, h) : [];
    const season = seasonOf(date);
    const featured = kitchens.length ? kitchens[(kOffset + di) % kitchens.length] : undefined;
    const isLeftoversDay = leftoversDay === weekday && light !== undefined;
    const isWeekend = weekday === 'sat' || weekday === 'sun';
    const specialsAhead = Array.from({ length: 6 - di }, (_, k) => themeFor(weekdayOf(addDays(opts.week_of, di + 1 + k)), h, opts.themes))
      .filter((t) => t === 'special' && themeServable(t, pool, cat)).length;
    const heavyCap = HEAVY_DISHES_PER_WEEK - specialsAhead;
    const riceMax = riceTarget.max - (signatureNeedsRice && st.signatures === 0 && specialsAhead > 0 && theme !== 'special' ? 1 : 0);
    /** Rajma and chole: the weekend's signature home dishes. Occasion dishes (dal makhani) are extra, not this. */
    const isPulseSpecial = (d: Dish) => d.course === 'legume' && d.tags.includes('special') && !d.occasion;
    const isHeavy = (d: Dish, slot: MealSlot) => d.weight === 'heavy' && (slot === 'lunch' || slot === 'dinner');

    const dishOk = (d: Dish, slot: MealSlot) =>
      d.meal_slots.includes(slot) && dietAllows(diet, d.type) && (!d.occasion || theme === 'special') && availableInSeason(d, season, cat) &&
      !(isAway(weekday) && (d.type === 'nonveg' || isPaneer(d)));

    const dishScore = (d: Dish): number => {
      let s = W.noise * hash(seed, di, d.id) - W.repeat * (st.daysCooked.get(d.id) ?? 0) + W.season * seasonFit(d, season, cat);
      if (d.kitchen && d.kitchen === featured) s += W.kitchenFeatured;
      if (h.kitchens) s += W.cuisineFit * cuisineFit(d, h);
      if (d.kitchen && st.yesterdayKitchens.has(d.kitchen) && kitchens.length > 1) s += W.kitchenRepeat;
      return s;
    };
    const dishCost = new Map<string, number>();
    const costOf = (d: Dish) => {
      let c = dishCost.get(d.id);
      if (c === undefined) dishCost.set(d.id, (c = perUnitCostPaise(perUnitRecipe(d, cat), cat)));
      return c;
    };

    const poolCosts = pool.filter((d) => d.course !== 'standalone').map(costOf).sort((a, b) => a - b);
    const medianDish = poolCosts[Math.floor(poolCosts.length / 2)] || 1;
    const nonvegShort = Math.max(0, nonvegTarget.min - st.nonvegSittings);
    // Veg days can't take it, so the pull grows over the days that can: a Wednesday-only household has one chance.
    // The same days in calendar order whatever weekday the week starts on.
    const nonvegDaysLeft = Math.max(1, Array.from({ length: 7 - di }, (_, k) => weekdayOf(addDays(opts.week_of, di + k)))
      .filter((d) => !h.veg_days?.includes(d) && !isAway(d)).length);
    const paneerDaysLeft = Math.max(1, Array.from({ length: 7 - di }, (_, k) => weekdayOf(addDays(opts.week_of, di + k))).filter((d) => !isAway(d)).length);
    const riceShort = Math.max(0, riceTarget.min - st.riceMeals);
    const paneerShort = Math.max(0, paneerMin - st.paneerSittings);
    const pulseAhead = di > 0 && st.pulseG >= PULSE_STEER_G_PER_DAY * di;

    const make = (meal: Meal, ds: Dish[], carried = false): Option => {
      const baseId = mealBaseId(meal);
      const base = baseId ? cat.bases.get(baseId)! : undefined;
      const cost = (carried ? 0 : ds.reduce((s, d) => s + costOf(d), 0)) + (base ? perUnitCostPaise(base.ingredients, cat) : 0);
      const rice = consumesRice(meal, cat);
      const baseCost = base ? perUnitCostPaise(base.ingredients, cat) : 0;
      const reference = medianDish * (carried ? 0 : Math.max(1, ds.length)) + baseCost || 1;
      const costTerm = Math.max(-COST_TERM_CLAMP, Math.min(COST_TERM_CLAMP, cost / reference - 1));
      let score = (ds.length ? ds.reduce((s, d) => s + dishScore(d), 0) / ds.length : 0) + tilt * costTerm;
      const carriesTheme = theme !== null && tSlots.includes(meal.slot) && ds.length > 0 && themeMatches(theme, meal, ds, cat);
      const specialAtBreakfast = theme === 'special' && meal.slot === 'breakfast';
      if (fewRice && rice && riceShort === 0 && !carriesTheme) score += W.riceBeyondTarget;
      // riceDinner steers ordinary rice away from dinner; the one-pot night's khichdi carries the theme.
      if (rice) score += (W.riceUrgency * riceShort) / (7 - di) + (meal.slot === 'dinner' && !carriesTheme ? rw.riceDinner : 0) +
        (st.lastRiceDay === di - 1 && fewRice ? W.riceAfterRice : 0);
      if (base?.kind === 'roti' && meal.slot !== 'breakfast') score += rw.roti;
      if (ds.some((d) => d.type === 'nonveg') && nonvegShort > 0) score += (W.nonvegUrgency * nonvegShort) / nonvegDaysLeft + (nonvegDaysLeft === 1 ? W.nonvegLastChance : 0);
      if (!carried && ds.some(isPaneer) && paneerShort > 0) score += (W.paneerUrgency * paneerShort) / paneerDaysLeft;
      if (!carried && ds.some((d) => d.course === 'dal' && varieties(d).includes(EVERYDAY_DAL))) score += W.everydayDal;
      if (meal.shape === 'thali' && ds[0]!.course === 'dal' && (varieties(ds[0]!).includes(EVERYDAY_DAL)
        ? (st.varietySittings.get(EVERYDAY_DAL) ?? 0) < VARIETY_SITTINGS_PER_WEEK
        : !st.daysCooked.has(ds[0]!.id))) score += W.dalRotation;
      if (meal.shape === 'thali' && rice && fewRice && !strictDalLunch && ds[0]!.course === 'dal' &&
        ds[0]!.bases.every((b) => b === 'rice') && !st.daysCooked.has(ds[0]!.id)) score += W.riceOnlyDal;
      // A 2–3 rice-meal week: only on roti (dal with roti is their lunch), never spending the rice the themes need.
      if (meal.slot === 'lunch' && (!fewRice || !rice) && ds.some((d) => isPulseCourse(d.course))) score += W.pulseAtLunch;
      if (ds.some(isFlatbread) && !carriesTheme) score += W.flatbreadRepeat * st.flatbreadMeals;
      if (meal.slot === 'breakfast') {
        const effortful = ds.reduce((m, d) => m + d.prep_mins, 0) + (base?.prep_mins ?? 0) >= EFFORTFUL_BREAKFAST_MINS;
        score += isWeekend ? (effortful ? W.weekendBreakfast : -W.weekendBreakfast) : effortful ? W.weekdayEffort : 0;
      }
      // Never against the thali's dal (the constant) or a meal carrying the theme (rajma-chawal on a
      // special day, khichdi on one-pot night): themes outrank the steer, as they outrank weights. A
      // special at breakfast (masala dosa with sambar) is still steered: the main meal can carry it.
      if (pulseAhead && !(carriesTheme && !specialAtBreakfast) && (meal.slot !== main || meal.shape !== 'thali')) score -= (W.pulseAhead * mealPulse(meal, ds)) / PORTION.pulse_g;
      // A special at breakfast meets the day's theme but earns no pull toward breakfast: the special is
      // the main meal's to carry, and a chole bhature morning simply counts when it happens.
      if (carriesTheme && !specialAtBreakfast) {
        score += W.theme;
        if (theme === 'special' && st.pulseSpecials === 0 && ds.some(isPulseSpecial)) score += W.pulseSpecial;
        if (theme === 'special' && st.signatures === 0 && ds.some((d) => d.tags.includes('signature'))) score += W.signature;
      }
      // Only a theme that replaces the thali (special; one-pot/paratha/fun for one-main-meal households)
      // excuses a main meal that isn't one. Dal day and protein day work inside the thali.
      const replacesThali = theme !== null && theme !== 'dal' && theme !== 'protein' && tSlots.includes(main!);
      // A roti lunch has no dal (founder rule), so sabzi + phulka is a full main meal, not a lesser one.
      const rotiLunch = meal.slot === 'lunch' && meal.shape === 'plate' && base?.kind === 'roti' && ds[0]!.course === 'sabzi';
      if (meal.slot === main && meal.shape !== 'thali' && !rotiLunch && !(replacesThali && themeMatches(theme!, meal, ds, cat))) score += W.notThali;
      if (!carried && ds.some((d) => isHeavy(d, meal.slot)) && st.lastHeavyDay === di - 1) score += W.heavyAfterHeavy;
      if (carried) score += W.carryForward;
      else if (meal.slot === light && ds.length) score += ds[0]!.weight === 'light' ? W.lightDinner : ds[0]!.weight === 'heavy' ? -W.lightDinner : 0;
      return { meal, dishes: ds, cost, score, rice, carried };
    };

    /** Single-dish meals for a slot: standalones and one-dish plates on each allowed base. */
    const singles = (slot: MealSlot, maxPrep = Infinity): Option[] => {
      const out: Option[] = [];
      for (const d of pool) {
        if (!dishOk(d, slot) || d.prep_mins > maxPrep) continue;
        if (d.texture === 'standalone') { out.push(make({ shape: 'standalone', slot, dish_id: d.id }, [d])); continue; }
        if (slot === 'snack') continue;
        for (const b of baseList) {
          if (!d.bases.includes(b.kind) || (b.kind === 'rice' && (d.texture !== 'gravy' || slot === 'breakfast'))) continue;
          // A gravy at breakfast is puri-aloo, luchi-alur dom or chole bhature, not a phulka meal.
          if (slot === 'breakfast' && d.texture === 'gravy' && b.kind !== 'puri' && b.kind !== 'bhatura') continue;
          out.push(make({ shape: 'plate', slot, base_id: b.id, dish_id: d.id }, [d]));
        }
      }
      return out;
    };

    const thalis = (slot: 'lunch' | 'dinner'): Option[] => {
      const dals = pool.filter((d) => isPulseCourse(d.course) && dishOk(d, slot));
      const sabzis = pool.filter((d) => d.course === 'sabzi' && dishOk(d, slot));
      const out: Option[] = [];
      for (const dal of dals) for (const sabzi of sabzis) for (const b of baseList) {
        if ((b.kind !== 'roti' && b.kind !== 'rice') || !dal.bases.includes(b.kind)) continue;
        if (slot === 'lunch' && dal.course === 'dal' && b.kind !== 'rice' && strictDalLunch) continue; // no dal at a roti lunch (Delhi, UP)
        if (sabzi.texture === 'gravy' && !sabzi.bases.includes(b.kind)) continue;
        out.push(make({ shape: 'thali', slot, base_id: b.id, dal_id: dal.id, sabzi_id: sabzi.id }, [dal, sabzi]));
      }
      return out;
    };

    /** Weekly caps on a single option, before the day is assembled. */
    const optionBlocked = (o: Option, relax: boolean) =>
      (strictDalLunch && o.meal.slot === 'lunch' && !o.rice && o.dishes.some((d) => d.course === 'dal')) || o.dishes.some((d) =>
      (!o.carried && !relax && (st.daysCooked.get(d.id) ?? 0) >= MAX_DAYS_PER_DISH) ||
      (!o.carried && isVegSabzi(d, cat) && di - (st.sabziLastDay.get(d.id) ?? -99) <= SABZI_GAP_DAYS) ||
      (!relax && isPulseCourse(d.course) && di - (st.dalLastDay.get(d.id) ?? -99) <= DAL_GAP_DAYS) ||
      (d.weekly_cap !== undefined && (st.daysCooked.get(d.id) ?? 0) >= d.weekly_cap) ||
      (d.type === 'nonveg' && st.nonvegSittings >= nonvegTarget.max) ||
      (isPaneer(d) && st.paneerSittings >= PANEER_SITTINGS_PER_WEEK) ||
      (isHeavy(d, o.meal.slot) && st.heavyDishes >= heavyCap)) ||
      (!relax && optionVarieties(o).some((v) => (st.varietySittings.get(v) ?? 0) >= VARIETY_SITTINGS_PER_WEEK)) ||
      (o.rice && st.riceMeals >= riceMax);

    /** Slots whose variety caps (dish repeats, dal gap, pulse/grain families) are relaxed for this attempt. */
    type Relaxed = ReadonlySet<MealSlot>;
    const top = (xs: Option[], k: number, relaxed: Relaxed) =>
      xs.filter((o) => !optionBlocked(o, relaxed.has(o.meal.slot))).sort((a, b) => b.score - a.score).slice(0, k);

    /** Weekly caps across the whole day (two sittings of non-veg, paneer, rice, heavy). */
    const dayCapsOk = (chosen: Option[], relaxed: Relaxed): boolean => {
      const sittings = (f: (d: Dish) => boolean) => chosen.filter((o) => o.dishes.some(f)).length;
      const heavy = new Set(chosen.flatMap((o) => o.dishes.filter((d) => isHeavy(d, o.meal.slot)).map((d) => d.id))).size;
      return st.nonvegSittings + sittings((d) => d.type === 'nonveg') <= nonvegTarget.max &&
        st.paneerSittings + sittings(isPaneer) <= PANEER_SITTINGS_PER_WEEK &&
        st.riceMeals + chosen.filter((o) => o.rice).length <= riceMax &&
        heavy <= 1 && st.heavyDishes + heavy <= heavyCap &&
        varietiesOk(chosen, relaxed);
    };
    /**
     * Pulse and grain families within the weekly cap. A family may go over only through a relaxed slot:
     * a meal in a slot that isn't relaxed never adds to a family that ends the day over the cap.
     */
    const varietiesOk = (chosen: Option[], relaxed: Relaxed = new Set()): boolean => {
      const n = new Map(st.varietySittings);
      for (const o of chosen) for (const v of optionVarieties(o)) n.set(v, (n.get(v) ?? 0) + 1);
      return chosen.every((o) => relaxed.has(o.meal.slot) || optionVarieties(o).every((v) => n.get(v)! <= VARIETY_SITTINGS_PER_WEEK));
    };

    // Snack: independent of the cooking session. Rotated by dish and by form, never two days running.
    let snack: Option | undefined;
    if (h.slots.includes('snack')) {
      const byDish = singles('snack')
        .filter((o) => o.dishes[0]!.id !== st.lastSnack && (st.snackDays.get(o.dishes[0]!.id) ?? 0) < SNACK_DAYS_PER_WEEK)
        .sort((a, b) => b.score - a.score);
      const formOk = (d: Dish) => !d.snack_form ||
        (d.snack_form !== st.lastSnackForm && (st.snackFormDays.get(d.snack_form) ?? 0) < SNACK_FORM_DAYS_PER_WEEK);
      const varietyOk = (o: Option) => varietiesOk([o]);
      snack = byDish.find((o) => formOk(o.dishes[0]!) && varietyOk(o)) ?? byDish.find(varietyOk) ?? byDish[0];
      if (!snack) throw new Error(`No snack fits ${date}: the snack pool is too small`);
    }

    /** `wide` lengthens every shortlist, for the day on which nothing on the usual ones fits together. */
    const assemble = (relaxed: Relaxed, wide = 1): { chosen: Option[]; score: number } | null => {
      const B = h.slots.includes('breakfast') ? top(singles('breakfast'), 6 * wide, relaxed) : [null];
      // Shortlist rice and non-rice main meals separately: when rice is urgent, a single shortlist can
      // fill up with rice thalis and leave no roti lunch, which locks a rice one-pot out of dinner.
      const mains = main ? [...thalis(main), ...singles(main)] : [];
      const isNonveg = (o: Option) => o.dishes.some((d) => d.type === 'nonveg');
      const shortlist = (os: Option[], k: number) => [...top(os.filter((o) => !isNonveg(o)), k * wide, relaxed), ...top(os.filter(isNonveg), TOP_K_NONVEG * wide, relaxed)];
      const M = main ? [...shortlist(mains.filter((o) => o.rice), TOP_K_MAIN / 2), ...shortlist(mains.filter((o) => !o.rice), TOP_K_MAIN / 2)] : [null];
      let best: { chosen: Option[]; score: number } | null = null;
      for (const b of B) for (const m of M) {
        const lightOpts: (Option | null)[] = [];
        if (!light) lightOpts.push(null);
        else if (isLeftoversDay) lightOpts.push(make({ shape: 'leftovers', slot: light }, []));
        else {
          // The lunch sabzi carried forward: from a thali, or from a sabzi-on-roti lunch.
          const lunchSabzi = m?.meal.shape === 'thali' ? cat.dishes.get(m.meal.sabzi_id)!
            : m?.meal.shape === 'plate' && m.dishes[0]!.course === 'sabzi' ? m.dishes[0]! : undefined;
          if (lunchSabzi) {
            for (const base of baseList) {
              if (!lunchSabzi.bases.includes(base.kind) || (base.kind === 'rice' && lunchSabzi.texture !== 'gravy')) continue;
              lightOpts.push(make({ shape: 'plate', slot: light, base_id: base.id, dish_id: lunchSabzi.id }, [lunchSabzi], true));
            }
          }
          // After a main session only a quick dish; after a thali never a second pulse dish. After a
          // sabzi-on-roti lunch, dal with roti is a fine dinner (the founder's rule is lunch only).
          const quick = lunchSabzi ? QUICK_DINNER_MINS : Infinity;
          lightOpts.push(...shortlist(singles(light, quick).filter((o) => m?.meal.shape !== 'thali' || o.dishes.every((d) => !isPulseCourse(d.course))), TOP_K_LIGHT));
        }
        for (const l of lightOpts) {
          const chosen = [b, m, l, snack ?? null].filter((o): o is Option => o !== null);
          const score = chosen.reduce((s, o) => s + o.score, 0);
          if (best && score <= best.score) continue;
          if (!dayCapsOk(chosen, relaxed)) continue;
          const day: Day = { date, meals: Object.fromEntries(chosen.map((o) => [o.meal.slot, o.meal])) };
          if (validateDay(day, h, cat).length) continue;
          best = { chosen, score };
        }
      }
      return best;
    };

    // Strict first. If no day fits, relax the variety caps for one meal at a time (breakfast, the snack,
    // the light meal, the main meal), and only then for the whole day: a thin breakfast pool must not
    // loosen the dal rotation at lunch.
    const daySlots = SLOT_ORDER.filter((x) => h.slots.includes(x));
    const attempts: Relaxed[] = [new Set(), ...(['breakfast', 'snack', light, main] as const)
      .filter((x): x is MealSlot => x !== undefined && daySlots.includes(x)).map((x) => new Set([x])), new Set(daySlots)];
    let best: { chosen: Option[]; score: number } | null = null;
    let relaxed: Relaxed = attempts[0]!;
    search: for (const wide of [1, 4]) for (const a of attempts) if ((best = assemble((relaxed = a), wide))) break search;
    if (best && relaxed.size) {
      const inRelaxed = best.chosen.filter((o) => relaxed.has(o.meal.slot));
      const over = inRelaxed.filter((o) => !o.carried).flatMap((o) => o.dishes.map((d) => ({ d, slot: o.meal.slot })))
        .filter(({ d }) => (st.daysCooked.get(d.id) ?? 0) >= MAX_DAYS_PER_DISH ||
          (isPulseCourse(d.course) && di - (st.dalLastDay.get(d.id) ?? -99) <= DAL_GAP_DAYS));
      if (over.length) warnings.push({ code: 'repeat_cap_relaxed', date, dish_ids: over.map((x) => x.d.id), slots: [...new Set(over.map((x) => x.slot))] });
      const counts = new Map(st.varietySittings);
      for (const o of best.chosen) for (const v of optionVarieties(o)) counts.set(v, (counts.get(v) ?? 0) + 1);
      const overFam = inRelaxed.filter((o) => optionVarieties(o).some((v) => counts.get(v)! > VARIETY_SITTINGS_PER_WEEK));
      const families = [...new Set(overFam.flatMap((o) => optionVarieties(o).filter((v) => counts.get(v)! > VARIETY_SITTINGS_PER_WEEK)))];
      if (families.length) warnings.push({ code: 'variety_cap_relaxed', date, families, slots: [...new Set(overFam.map((o) => o.meal.slot))] });
    }
    if (!best) throw new Error(`No valid day could be built for ${date}: the dish pool is too small for these rules`);

    const day: Day = { date, meals: Object.fromEntries(best.chosen.map((o) => [o.meal.slot, o.meal])) };
    if (theme) {
      day.theme = theme;
      const met = best.chosen.some((o) => tSlots.includes(o.meal.slot) && o.dishes.length && themeMatches(theme, o.meal, o.dishes, cat));
      if (!met) warnings.push({ code: 'theme_unmet', date, theme });
    }

    // Commit the day to the weekly state.
    const distinct = new Map(best.chosen.flatMap((o) => o.dishes).map((d) => [d.id, d]));
    st.yesterdayKitchens = new Set();
    const heavyToday = new Set(best.chosen.flatMap((o) => o.dishes.filter((d) => isHeavy(d, o.meal.slot)).map((d) => d.id))).size;
    for (const d of distinct.values()) {
      if (d.meal_slots.includes('snack')) {
        st.snackDays.set(d.id, (st.snackDays.get(d.id) ?? 0) + 1);
        st.lastSnack = d.id;
        st.lastSnackForm = d.snack_form ?? null;
        if (d.snack_form) st.snackFormDays.set(d.snack_form, (st.snackFormDays.get(d.snack_form) ?? 0) + 1);
        continue;
      }
      st.daysCooked.set(d.id, (st.daysCooked.get(d.id) ?? 0) + 1);
      if (isVegSabzi(d, cat)) st.sabziLastDay.set(d.id, di);
      if (isPulseCourse(d.course)) st.dalLastDay.set(d.id, di);
      if (d.kitchen) st.yesterdayKitchens.add(d.kitchen);
    }
    st.heavyDishes += heavyToday;
    if (heavyToday) st.lastHeavyDay = di;
    for (const o of best.chosen) {
      if (o.dishes.some((d) => d.type === 'nonveg')) st.nonvegSittings++;
      if (o.dishes.some(isPaneer)) st.paneerSittings++;
      if (o.dishes.some(isFlatbread)) st.flatbreadMeals++;
      if (o.rice) { st.riceMeals++; st.lastRiceDay = di; }
      st.pulseG += mealPulse(o.meal, o.dishes);
      if (theme === 'special' && tSlots.includes(o.meal.slot) && o.dishes.some(isPulseSpecial)) st.pulseSpecials++;
      if (theme === 'special' && tSlots.includes(o.meal.slot) && o.dishes.some((d) => d.tags.includes('signature'))) st.signatures++;
      for (const v of optionVarieties(o)) st.varietySittings.set(v, (st.varietySittings.get(v) ?? 0) + 1);
    }
    days.push(day);
  }
  if (st.nonvegSittings < nonvegTarget.min) warnings.push({ code: 'nonveg_below_default', planned: st.nonvegSittings, default_min: nonvegTarget.min });
  if (st.paneerSittings < paneerMin) warnings.push({ code: 'paneer_below_default', planned: st.paneerSittings, default_min: paneerMin });
  if (st.riceMeals < riceTarget.min) warnings.push({ code: 'rice_below_target', planned: st.riceMeals, target_min: riceTarget.min });
  return { week: { week_of: opts.week_of, days } satisfies Week, warnings };
}

// ─── Notes derived from a finished week ───────────────────────────────────────────────────────

/** Soak the night before: Monday's rajma shows up on Sunday evening. */
export function prepNotes(week: Week, cat: Catalogue): PrepNote[] {
  const out: PrepNote[] = [];
  for (const day of week.days)
    for (const [slot, meal] of Object.entries(day.meals) as [MealSlot, Meal][]) {
      if (isCarriedForward(day, slot)) continue;
      for (const id of mealDishIds(meal))
        if (cat.dishes.get(id)?.soak_overnight) out.push({ evening_of: addDays(day.date, -1), for_date: day.date, slot, dish_id: id, action: 'soak' });
    }
  return out;
}

/** Light standalones the week's shopping already covers (staples plus perishables already on the list). */
function leftoversNotes(week: Week, grocery: GroceryList, pool: readonly Dish[], h: Household, cat: Catalogue): LeftoversNote[] {
  const bought = new Set(grocery.lines.map((l) => l.ingredient_id));
  const out: LeftoversNote[] = [];
  for (const day of week.days)
    for (const [slot, meal] of Object.entries(day.meals) as [MealSlot, Meal][]) {
      if (meal.shape !== 'leftovers') continue;
      const diet = effectiveDiet(h, day.date);
      const suggestion_ids = pool
        .filter((d) => d.texture === 'standalone' && d.weight === 'light' && d.meal_slots.includes(slot) && dietAllows(diet, d.type))
        .filter((d) => d.ingredients.every((x) => cat.ingredients.get(x.ingredient_id)!.cadence === 'monthly' || bought.has(x.ingredient_id)))
        .map((d) => d.id).sort();
      out.push({ date: day.date, slot, suggestion_ids });
    }
  return out;
}

/**
 * Plans a week: themed days, a dal + sabzi thali as the main meal, a light dinner (the lunch sabzi
 * carried forward, or one quick dish), batch quantities, the grocery list, and cost against the budget.
 *
 * The budget is a ceiling, not a target. The natural week is returned as is, and money left over is
 * reported as savings. Only if that week exceeds the ceiling does the planner lean cheaper. If no
 * valid week fits, it returns the cheapest one with status 'over_budget'. It never hides a miss and
 * never inflates portions or picks dishes to use budget up.
 *
 * TODO(prices): seed prices are unverified estimates; check against real Instamart prices first.
 * TODO(essentials): milk, fruit and eggs are real weekly spend and are not in the plan yet.
 */
export function planWeek(h: Household, cat: Catalogue, opts: PlanOptions): PlanResult {
  const seed = opts.seed ?? 1;
  const ceiling = householdBudgetWeeklyPaise(h);
  const pool = dishPool(h, cat);

  const build = (tilt: number) => {
    const { week, warnings } = buildWeek(h, cat, pool, opts, seed, tilt);
    const cooking = week.days.map((d) => cookingFor(d, h, cat));
    const grocery = groceryList(cooking, cat);
    return { week, warnings, cooking, grocery, total: grocery.total_paise };
  };

  let chosen = build(0);
  if (chosen.total > ceiling) {
    for (const tilt of CHEAPER_TILTS) {
      const c = build(tilt);
      if (c.total < chosen.total) chosen = c;
      if (chosen.total <= ceiling) break;
    }
  }

  const violations = validateWeek(chosen.week, h, cat);
  if (violations.length) throw new Error(`Planner produced an invalid week: ${JSON.stringify(violations)}`);

  const warnings: PlanWarning[] = [...chosen.warnings];
  const pulse = Math.round(pulseGramsPerAdultDay(chosen.week, cat));
  // Measured intake is a whole day's eating; a household that plans one main meal eats the rest elsewhere.
  const plansWholeDay = h.slots.includes('lunch') && h.slots.includes('dinner');
  if (plansWholeDay && pulse < PULSE_MEASURED_G_PER_DAY.hces) warnings.push({ code: 'pulse_below_measured', g_per_adult_day: pulse, measured_min: PULSE_MEASURED_G_PER_DAY.hces });
  for (const slot of h.slots) {
    const n = pool.filter((d) => d.meal_slots.includes(slot)).length;
    if (n < 3) warnings.unshift({ code: 'thin_pool', slot, dishes: n });
  }

  const within = chosen.total <= ceiling;
  return {
    week: chosen.week,
    cooking: chosen.cooking,
    grocery: chosen.grocery,
    region: cerealRegime(h),
    intake: { pulse_g_per_adult_day: pulse },
    prep: prepNotes(chosen.week, cat),
    leftovers: leftoversNotes(chosen.week, chosen.grocery, pool, h, cat),
    warnings,
    budget: {
      ceiling_paise: ceiling,
      total_paise: chosen.total,
      status: within ? 'within_budget' : 'over_budget',
      under_budget_paise: within ? ceiling - chosen.total : 0,
      over_budget_paise: within ? 0 : chosen.total - ceiling,
    },
  };
}

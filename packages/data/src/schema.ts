// Seed dataset schema. Money is integer paise. Quantities are in the ingredient's base unit.

export type BaseUnit = 'g' | 'ml' | 'piece';

/** CLAUDE.md category. Kept as-is; cadence is a separate explicit field (see below). */
export type IngredientCategory = 'staple' | 'perishable' | 'spice' | 'dairy';

/**
 * Decision 5: staples monthly, perishables weekly.
 * Explicit rather than derived from category, because the mapping has exceptions
 * (onions/potatoes are "perishable" but keep for weeks; ghee is "dairy" but monthly).
 */
export type PurchaseCadence = 'monthly' | 'weekly';

/** What an ingredient is, for portioning. 'aromatic' = onion/tomato/ginger/garlic/chilli/herbs: never a primary. */
export type FoodGroup =
  | 'cereal' | 'pulse' | 'vegetable' | 'aromatic' | 'paneer' | 'egg' | 'meat' | 'fish'
  | 'dairy' | 'fat' | 'spice' | 'other';

/** Primary-vegetable portion depends on density: leafy 150 g, gourd 200 g, dense root 100 g, else ~115 g. */
export type VegDensity = 'leafy' | 'gourd' | 'root' | 'regular';

/**
 * Ingredients a household thinks of as the same thing. An ingredient without a family is its own.
 *  - vegetables: phool gobhi and patta gobhi are both "gobhi"; palak and sarson are both "saag". Two
 *    dishes led by the same family are not served on one day.
 *  - pulses: moong dal and whole moong are "moong"; chana dal, kala chana and roasted chana are "chana".
 *    Pulses and non-staple grains count toward the weekly variety cap as a family.
 *  - grains: rava and vermicelli are both "sooji" (vermicelli is made from it), so rava upma and
 *    vermicelli upma are one upma as far as the week's variety goes.
 */
export type IngredientFamily = 'gobhi' | 'saag' | 'moong' | 'chana' | 'sooji' | 'urad';

/**
 * How a batch quantity grows with the number of portions n:
 * linear ×n · oil ×n^0.8 · whole-spice tadka ×1.3 per doubling · ground masala and salt ×1.5 per doubling.
 */
export type ScalingClass = 'linear' | 'oil' | 'whole_spice' | 'ground_spice';

/** Planner seasons: winter Nov–Feb, summer Mar–Jun, monsoon Jul–Oct. */
export type Season = 'winter' | 'summer' | 'monsoon';

export type Allergen = 'dairy' | 'gluten' | 'peanut' | 'tree_nut' | 'egg' | 'soy' | 'sesame' | 'mustard';

export interface Ingredient {
  id: string;                 // kebab-case, stable: 'toor-dal'
  name: string;               // English/Hinglish as a shopper searches it: 'Toor Dal'
  name_hi: string;            // Devanagari: 'तूर दाल'
  category: IngredientCategory;
  cadence: PurchaseCadence;
  base_unit: BaseUnit;
  /** Most common retail pack on quick-commerce, in base_unit (1000 for 1kg atta, 6 for eggs). */
  typical_pack_size: number;
  allergens: Allergen[];
  /** Shelf price swings seasonally (onion, tomato, greens). UI must caveat the estimate, not state it flatly. */
  volatile: boolean;
  food_group: FoodGroup;
  /** Vegetables only. */
  veg_density?: VegDensity;
  /** See IngredientFamily. Vegetables, pulses and non-staple grains only. */
  family?: IngredientFamily;
  /**
   * Eaten most days by design (atta, rice, idli-dosa batter, makki atta): exempt from the weekly variety
   * cap that every other pulse and grain is under (no dal variety, poha or rava more than twice a week).
   */
  everyday_staple?: boolean;
  scaling: ScalingClass;
  /** Edible fraction of the as-bought weight (peel, stems, bone). 1 for dry goods. Estimates. */
  yield_factor: number;
  /**
   * Produce with a clear North Indian season: methi, palak, sarson, gajar, gobhi in winter; tinda, lauki,
   * bhindi in summer and the monsoon. Absent = available and eaten all year (or frozen). The planner
   * weights dishes up in season and down out of it; it never excludes them, unless season_only is set.
   */
  seasons?: Season[];
  /**
   * Not sold out of its season at all (sarson): a dish led by it is excluded out of season, not merely
   * weighted down. Sarson ka saag is a winter dish; in June there is no sarson to buy. Most seasonal
   * produce (methi, gajar, gobhi, lauki) is in city shops all year and stays a weighting.
   */
  season_only?: boolean;
  /**
   * Protein per 100 g / 100 ml, or per ONE piece when base_unit is 'piece'.
   * Planning input only, not nutrition tracking. Dish protein is derived from this, never typed in.
   */
  protein_g_per_100: number;
}

export type DishType = 'veg' | 'egg' | 'nonveg';
export type Region = 'north' | 'south' | 'east' | 'west' | 'northeast' | 'pan_indian';
export type Difficulty = 1 | 2 | 3;   // 1 = any bai/flatmate can make it, 3 = needs skill or time
/** 'snack' is the optional evening occasion (chai time): chaas, roasted chana, sundal, dhokla. */
export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

/**
 * Meal shapes live in core (thali, plate, standalone, leftovers). The dataset fixes, per dish:
 *  - texture: dry / gravy / standalone (standalones are the whole meal, no base)
 *  - course: at a thali the plate holds one wet pulse dish ('dal' or 'legume') and one 'sabzi'
 * Rice and roti never appear in the same meal.
 */
export type Texture = 'dry' | 'gravy' | 'standalone';
/**
 * puri is its own kind: fried, festive, and only right with a few dishes (chole, aloo tamatar).
 * makki is makki di roti (maize): the hard pairing for sarson ka saag, and not a wheat phulka.
 * bhatura is chole's alone: fried maida bread, a weekend breakfast or special.
 * Only roti and rice carry a thali.
 */
export type BaseKind = 'rice' | 'roti' | 'puri' | 'makki' | 'bhatura';

/**
 * What a dish is at the plate.
 *  dal        — a dal: dal tadka, moong, masoor, kadhi, sambar, rasam. The wet pulse dish of a thali;
 *               decides the base. Never at a lunch without rice (founder rule, Dec 2026).
 *  legume     — a whole-legume curry: rajma, chole. Takes the dal's place at a thali and decides the base
 *               the same way, but is not a dal: the no-dal-at-a-roti-lunch rule does not apply to it.
 *  sabzi      — the second dish of a thali: vegetables, paneer, soya, egg, meat or fish.
 *  standalone — the whole meal (poha, khichdi, biryani), or a snack.
 */
export type Course = 'dal' | 'legume' | 'sabzi' | 'standalone';

/** The wet pulse dish of a thali: a dal or a legume curry. At most one a day. */
export const isPulseCourse = (c: Course): boolean => c === 'dal' || c === 'legume';

/** Light vs rich, for spreading rich dishes through the week (heavy: rajma, chole, paneer gravies, biryani). */
export type Weight = 'light' | 'medium' | 'heavy';

/**
 * What kind of evening snack a dish is, so the week rotates forms rather than chaat variants:
 * the same form never two days running and at most twice a week. Snacks only.
 */
export type SnackForm = 'chaat' | 'drink' | 'roasted' | 'fruit' | 'steamed' | 'namkeen' | 'tempered';

/**
 * Themed-day membership. 'protein' is derived from ingredients, never tagged. 'signature' marks a
 * cuisine's canonical weekend special (rajma-chawal in the North): one special day a week gets it
 * whenever the household's pool has one.
 */
export type DishTag = 'one_pot' | 'stuffed_paratha' | 'fun' | 'special' | 'signature';

/** The regional kitchen a dish comes from, for rotating kitchens across the week. null = everyday home food. */
export type Kitchen =
  | 'punjabi' | 'up' | 'bihari' | 'bengali' | 'odia' | 'assamese' | 'northeast'
  | 'gujarati' | 'maharashtrian' | 'goan' | 'tamil' | 'kerala' | 'udupi' | 'hyderabadi' | 'indo_chinese';

/** What a dish is eaten with. One per person per meal; quantities are for one person. */
export interface Base {
  id: string;                 // 'phulka', 'plain-rice', 'jeera-rice'
  name: string;
  name_hi: string;
  kind: BaseKind;
  prep_mins: number;
  ingredients: DishIngredient[];   // phulka = 3 rotis (90 g atta); rice = 75 g dry
}

export interface Dish {
  id: string;
  name: string;               // Hinglish as people say it: 'Rajma'
  name_hi: string;
  type: DishType;
  /**
   * Where the dish is eaten, origin first. Lets a dish serve more than one cuisine choice without
   * duplicating it: poha is Maharashtrian and Indori, upma is South Indian and an everyday North
   * Indian breakfast. A cuisine choice admits a dish if any of its regions match.
   */
  regions: Region[];
  texture: Texture;
  meal_slots: MealSlot[];
  /**
   * Which bases this dish may be served on.
   *  dry        → exactly ['roti']
   *  gravy      → defaults to ['rice', 'roti']; narrowed where a dish has a canonical base: rajma, kadhi,
   *                sambar, rasam, macher jhol → rice; chole → rice or puri; sarson ka saag → makki only
   *  standalone → []
   * At a thali the dal's bases decide the base; a dry sabzi goes with either.
   */
  bases: BaseKind[];
  course: Course;
  weight: Weight;
  tags: DishTag[];
  kitchen: Kitchen | null;
  /** An occasion dish (dal makhani): only on a 'special' themed day, never in the everyday rotation. */
  occasion: boolean;
  /**
   * Breakfast dishes only (present exactly when meal_slots has 'breakfast').
   *  is_sweet   — sweet items are never paired with dahi, pickle or chutney
   *  standalone — a complete breakfast by itself (poha, upma, paratha). When false (idli, dosa, chilla)
   *               the dish lists what it needs in pairs_with. Not the same as texture 'standalone',
   *               which only means "served without a base".
   */
  breakfast?: { is_sweet: boolean; standalone: boolean };
  /**
   * What the dish is incomplete without, served alongside at whatever sitting it lands in: idli with
   * sambar and coconut chutney, chilla with green chutney. Bought and costed like dahi at lunch.
   */
  pairs_with?: Pairing[];
  /** Evening snacks only: the form, for rotation. */
  snack_form?: SnackForm;
  /** Aspirational dishes (chole, biryani, dal makhani) are capped at this many days a week. */
  weekly_cap?: number;
  /** Served with roasted papad (khichdi, pulao). */
  with_papad: boolean;
  /**
   * Consumes the day's single rice slot. True for rice-based standalones (biryani, pulao, khichdi,
   * curd rice, lemon rice). False for idli/dosa, pav bhaji, thukpa. Always false for dry/gravy:
   * their rice, if any, comes from the base.
   */
  counts_as_rice_meal: boolean;
  prep_mins: number;          // active + passive, from raw ingredients to plate; excludes overnight soaking
  difficulty: Difficulty;
  /** Needs soaking the night before (rajma, chole, sabudana). The bai/flatmate must be told a day early. */
  soak_overnight: boolean;
  /** No onion/garlic — matters for Jain and some vrat days. Derived-checkable from ingredients. */
  no_onion_garlic: boolean;
  image_ref: string | null;
  ingredients: DishIngredient[];
}

/**
 * Something served alongside a meal and bought for it: dahi or raita and a kachumber salad with lunch,
 * papad with khichdi and pulao. Which meals get which is a core rule; the recipe lives here.
 */
/** Accompaniments a dish itself calls for (see Dish.pairs_with), as opposed to the sitting's sides. */
export type Pairing = 'sambar' | 'coconut-chutney' | 'green-chutney';

export interface Accompaniment {
  id: 'dahi' | 'salad' | 'papad' | Pairing;
  name: string;
  name_hi: string;
  ingredients: DishIngredient[];   // per person per sitting, ESTIMATES (curd intake is unmeasured)
}

export interface DishIngredient {
  ingredient_id: string;
  /**
   * Per ONE adult serving, in the ingredient's base_unit, measured as purchased:
   * dry weight for rice/dal/atta, raw weight with bone for chicken, whole for eggs.
   * Decimals allowed (0.5 g turmeric). Quantities are not money, so floats are fine here.
   */
  qty_per_serving: number;
}

/**
 * Seed price for an ingredient. Priced per PACK, not per base unit:
 *  - keeps money integer (salt at ₹28/kg is 2.8 paise/g — not an integer)
 *  - matches how quick-commerce actually sells (you can't buy 7 g of jeera)
 * Per-unit cost is derived in core as pack_price_paise / pack_size at compute time.
 */
export interface PriceSeed {
  ingredient_id: string;
  provider_id: 'estimate';    // live provider quotes replace these; UI must label as estimate
  pack_size: number;          // in ingredient base_unit
  pack_price_paise: number;   // integer
  as_of: string;              // ISO date
  source: string;             // how the estimate was formed
}

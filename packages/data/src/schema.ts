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
 * How a batch quantity grows with the number of portions n:
 * linear ×n · oil ×n^0.8 · whole-spice tadka ×1.3 per doubling · ground masala and salt ×1.5 per doubling.
 */
export type ScalingClass = 'linear' | 'oil' | 'whole_spice' | 'ground_spice';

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
  scaling: ScalingClass;
  /** Edible fraction of the as-bought weight (peel, stems, bone). 1 for dry goods. Estimates. */
  yield_factor: number;
  /**
   * Protein per 100 g / 100 ml, or per ONE piece when base_unit is 'piece'.
   * Planning input only, not nutrition tracking. Dish protein is derived from this, never typed in.
   */
  protein_g_per_100: number;
}

export type DishType = 'veg' | 'egg' | 'nonveg';
export type Region = 'north' | 'south' | 'east' | 'west' | 'northeast' | 'pan_indian';
export type Difficulty = 1 | 2 | 3;   // 1 = any bai/flatmate can make it, 3 = needs skill or time
export type MealSlot = 'breakfast' | 'lunch' | 'dinner';

/**
 * A meal is exactly one dish plus at most one base. Three shapes:
 *  - roti meal:  3 rotis per person + one dry OR gravy dish
 *  - rice meal:  rice per person + one gravy dish (never dry; never at breakfast)
 *  - standalone: biryani, poha, dosa, pav bhaji… no base, nothing alongside
 * Rice and roti never appear in the same meal.
 */
export type Texture = 'dry' | 'gravy' | 'standalone';
export type BaseKind = 'rice' | 'roti';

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
   *  gravy      → defaults to ['rice', 'roti']; narrowed where a pairing looks wrong (sambar is rice-only)
   *  standalone → []
   */
  bases: BaseKind[];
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

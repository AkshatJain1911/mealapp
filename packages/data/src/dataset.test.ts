import { describe, expect, it } from 'vitest';
import { accompaniments, bases, dishes, ingredients, priceSeeds, indexIngredients, dishProteinPerServing, type Dish, type MealSlot } from './index';
import { marginalServingPaise } from './derive';
import { pricedIngredientIds } from './prices';

const idx = indexIngredients(ingredients);
const prices = new Map(priceSeeds.map((p) => [p.ingredient_id, p]));
const recipes = [...dishes, ...bases];
const allRecipes = [...recipes, ...accompaniments];
const isSnack = (d: Dish) => d.meal_slots.includes('snack');
const MEAT = new Set(['chicken', 'chicken-keema', 'mutton', 'fish', 'prawns']);
const ALLIUM = new Set(['onion', 'garlic']);
const RICE_INGREDIENTS = new Set(['rice', 'basmati-rice']);
/** Cooked rice served as a South Indian tiffin, like idli: never takes the day's rice slot (still counted in quantities). */
const RICE_TIFFINS = new Set(['pongal']);
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

describe('ingredients', () => {
  it('have unique kebab-case ids', () => {
    const ids = ingredients.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(ID);
  });

  it('have positive integer pack sizes and non-negative protein', () => {
    for (const i of ingredients) {
      expect(Number.isInteger(i.typical_pack_size) && i.typical_pack_size > 0, i.id).toBe(true);
      expect(i.protein_g_per_100, i.id).toBeGreaterThanOrEqual(0);
    }
  });

  it('are all used by at least one dish, base or accompaniment', () => {
    const used = new Set(allRecipes.flatMap((d) => d.ingredients.map((x) => x.ingredient_id)));
    expect(ingredients.filter((i) => !used.has(i.id)).map((i) => i.id)).toEqual([]);
  });

  it('carry consistent portioning fields', () => {
    for (const i of ingredients) {
      expect(i.veg_density !== undefined, `${i.id} veg_density iff vegetable`).toBe(i.food_group === 'vegetable');
      expect(i.yield_factor > 0 && i.yield_factor <= 1, i.id).toBe(true);
      if (['cereal', 'pulse', 'spice', 'fat'].includes(i.food_group)) expect(i.yield_factor, i.id).toBe(1);
      expect(i.scaling === 'oil', `${i.id} oil scaling iff fat`).toBe(i.food_group === 'fat');
      if (i.scaling === 'whole_spice' || i.scaling === 'ground_spice') expect(['spice', 'aromatic']).toContain(i.food_group);
    }
  });

  it('give families only to vegetables and pulses: both gobhis are gobhi, dal and sprouts are moong', () => {
    for (const i of ingredients) if (i.family) expect(['vegetable', 'pulse', 'cereal'], i.id).toContain(i.food_group);
    expect(idx.get('rava')?.family).toBe('sooji');
    expect(idx.get('vermicelli')?.family).toBe('sooji');
    expect(idx.get('cabbage')?.family).toBe('gobhi');
    expect(idx.get('cauliflower')?.family).toBe('gobhi');
    expect(idx.get('moong-whole')?.family).toBe('moong');
    expect(idx.get('roasted-chana')?.family).toBe('chana');
  });

  it('exempt only atta, rice, makki atta and idli batter from the weekly variety cap', () => {
    expect(ingredients.filter((i) => i.everyday_staple).map((i) => i.id).sort())
      .toEqual(['atta', 'basmati-rice', 'idli-dosa-batter', 'makki-atta', 'rice']);
  });

  it('tag seasons only on vegetables, with the winter greens and summer gourds where expected', () => {
    for (const i of ingredients) if (i.seasons) expect(i.food_group, i.id).toBe('vegetable');
    for (const id of ['methi-leaves', 'spinach', 'mustard-greens', 'carrot', 'cauliflower']) expect(idx.get(id)?.seasons, id).toEqual(['winter']);
    for (const id of ['tinda', 'lauki', 'okra']) expect(idx.get(id)?.seasons, id).toEqual(['summer', 'monsoon']);
  });

  it('flag the seasonally volatile produce and never staples', () => {
    for (const id of ['onion', 'tomato', 'spinach', 'coriander-leaves']) expect(idx.get(id)?.volatile, id).toBe(true);
    for (const i of ingredients) if (i.category === 'staple' || i.category === 'spice') expect(i.volatile, i.id).toBe(false);
  });
});

describe('prices', () => {
  it('exist exactly once per ingredient, with no stray entries', () => {
    expect(priceSeeds.length).toBe(ingredients.length);
    expect(pricedIngredientIds.filter((id) => !idx.has(id))).toEqual([]);
  });

  it('are positive integer paise for the typical pack, labelled as estimates', () => {
    for (const p of priceSeeds) {
      expect(Number.isInteger(p.pack_price_paise) && p.pack_price_paise > 0, p.ingredient_id).toBe(true);
      expect(p.pack_size).toBe(idx.get(p.ingredient_id)!.typical_pack_size);
      expect(p.provider_id).toBe('estimate');
    }
  });
});

describe('bases and accompaniments', () => {
  it('accompaniments are the lunch sides and the pairings, from known ingredients', () => {
    expect(accompaniments.map((a) => a.id).sort()).toEqual(['coconut-chutney', 'dahi', 'green-chutney', 'papad', 'salad', 'sambar']);
    for (const a of accompaniments) for (const x of a.ingredients) expect(idx.has(x.ingredient_id), `${a.id} → ${x.ingredient_id}`).toBe(true);
  });

  it('cover every kind with unique ids', () => {
    expect(new Set(bases.map((b) => b.kind))).toEqual(new Set(['rice', 'roti', 'puri', 'makki', 'bhatura']));
    expect(new Set(bases.map((b) => b.id)).size).toBe(bases.length);
  });
});

describe('dishes', () => {
  it('have exactly 145 dishes and ids unique across dishes and bases', () => {
    expect(dishes.length).toBe(145);
    const ids = recipes.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(ID);
  });

  it('cover the planned regional and dietary mix', () => {
    const count = (f: (d: Dish) => string) =>
      dishes.reduce<Record<string, number>>((acc, d) => ((acc[f(d)] = (acc[f(d)] ?? 0) + 1), acc), {});
    // By region of origin (regions[0]).
    expect(count((d) => d.regions[0]!)).toEqual({ north: 44, south: 28, west: 29, east: 21, northeast: 3, pan_indian: 20 });
    expect(count((d) => d.type)).toEqual({ veg: 118, egg: 9, nonveg: 18 });
    expect(count((d) => d.course)).toEqual({ dal: 18, legume: 3, sabzi: 57, standalone: 67 });
  });

  it('list each region once, never pan_indian alongside another', () => {
    for (const d of dishes) {
      expect(d.regions.length, d.id).toBeGreaterThan(0);
      expect(new Set(d.regions).size, d.id).toBe(d.regions.length);
      if (d.regions.includes('pan_indian')) expect(d.regions, d.id).toEqual(['pan_indian']);
    }
  });

  it('give North Indian veg households a real breakfast rotation', () => {
    const northVegBreakfasts = dishes.filter((d) =>
      d.type === 'veg' && d.meal_slots.includes('breakfast') && (d.regions.includes('north') || d.regions.includes('pan_indian')));
    expect(northVegBreakfasts.length).toBeGreaterThanOrEqual(10);
  });

  it('reference only known ingredients, once each, with positive quantities', () => {
    for (const d of recipes) {
      const seen = new Set<string>();
      for (const { ingredient_id, qty_per_serving } of d.ingredients) {
        expect(idx.has(ingredient_id), `${d.id} → ${ingredient_id}`).toBe(true);
        expect(seen.has(ingredient_id), `${d.id} repeats ${ingredient_id}`).toBe(false);
        expect(qty_per_serving, `${d.id} → ${ingredient_id}`).toBeGreaterThan(0);
        seen.add(ingredient_id);
      }
    }
  });

  it('give every cuisine a dal and at least four veg sabzis for the thali', () => {
    for (const region of ['north', 'south', 'east', 'west'] as const) {
      const inPool = dishes.filter((d) => d.regions.includes(region) || d.regions.includes('pan_indian'));
      expect(inPool.filter((d) => d.course === 'dal').length, region).toBeGreaterThanOrEqual(3);
      expect(inPool.filter((d) => d.course === 'sabzi' && d.type === 'veg').length, region).toBeGreaterThanOrEqual(4);
      expect(inPool.filter((d) => d.tags.includes('special') && d.type === 'veg').length, `${region} specials`).toBeGreaterThanOrEqual(2);
    }
  });

  it('mark course consistently: dals and legume curries are pulse gravies, standalones are exactly the standalone texture', () => {
    expect(dishes.filter((d) => d.course === 'legume').map((d) => d.id).sort()).toEqual(['chole', 'matki-usal', 'rajma']);
    for (const d of dishes) {
      expect(d.course === 'standalone', d.id).toBe(d.texture === 'standalone');
      if (d.course === 'dal' || d.course === 'legume') {
        expect(d.texture, d.id).toBe('gravy');
        expect(d.ingredients.some((x) => idx.get(x.ingredient_id)!.food_group === 'pulse'), d.id).toBe(true);
      }
    }
  });

  it('keep snacks as light standalones in the snack slot only, at least ten of them', () => {
    const snacks = dishes.filter(isSnack);
    expect(snacks.length).toBeGreaterThanOrEqual(10);
    for (const d of snacks) {
      expect(d.meal_slots, d.id).toEqual(['snack']);
      expect(d.texture, d.id).toBe('standalone');
      expect(d.weight, d.id).toBe('light');
      expect(d.counts_as_rice_meal, d.id).toBe(false);
    }
  });

  it('give every snack, and only snacks, a form; North Indian households get at least five forms', () => {
    for (const d of dishes) expect(d.snack_form !== undefined, d.id).toBe(isSnack(d));
    const north = dishes.filter((d) => isSnack(d) && (d.regions.includes('north') || d.regions.includes('pan_indian')));
    expect(new Set(north.map((d) => d.snack_form)).size).toBeGreaterThanOrEqual(5);
  });

  it('keep dal makhani out of the everyday rotation and cap aspirational dishes at once a week', () => {
    const byId = new Map(dishes.map((d) => [d.id, d]));
    expect(dishes.filter((d) => d.occasion).map((d) => d.id)).toEqual(['dal-makhani']);
    for (const id of ['dal-makhani', 'chole', 'hyderabadi-chicken-biryani', 'veg-biryani', 'pav-bhaji', 'misal-pav']) expect(byId.get(id)?.weekly_cap, id).toBe(1);
    for (const id of ['rajma', 'chole', 'dal-makhani', 'matar-paneer', 'soya-chunks-curry']) expect(byId.get(id)?.weight, id).toBe('heavy');
    for (const id of ['moong-dal-khichdi', 'veg-pulao']) expect(byId.get(id)?.with_papad, id).toBe(true);
  });

  it('give each tag enough dishes to fill its themed day', () => {
    for (const tag of ['one_pot', 'stuffed_paratha', 'fun', 'special'] as const)
      expect(dishes.filter((d) => d.tags.includes(tag)).length, tag).toBeGreaterThanOrEqual(3);
    for (const d of dishes) if (d.tags.includes('one_pot') || d.tags.includes('stuffed_paratha')) expect(d.texture, d.id).toBe('standalone');
  });

  it('take bases consistent with their texture', () => {
    for (const d of dishes) {
      if (d.texture === 'dry') expect(d.bases, d.id).toEqual(['roti']);
      if (d.texture === 'standalone') expect(d.bases, d.id).toEqual([]);
      if (d.texture === 'gravy') {
        expect(d.bases.length, d.id).toBeGreaterThan(0);
        expect(new Set(d.bases).size, d.id).toBe(d.bases.length);
      }
    }
  });

  it('keep the canonical pairings: rajma, kadhi, sambar, rasam → rice; chole → rice or puri', () => {
    const byId = new Map(dishes.map((d) => [d.id, d]));
    for (const id of ['rajma', 'kadhi', 'kadhi-pakora', 'sambar', 'rasam', 'macher-jhol', 'masor-tenga']) expect(byId.get(id)?.bases, id).toEqual(['rice']);
    expect(byId.get('chole')?.bases).toEqual(['rice', 'puri', 'bhatura']);
    expect(byId.get('dal-tadka')?.bases).toEqual(['rice', 'roti']);
    // Saag goes with makki di roti, never a wheat phulka; makki roti goes with nothing else.
    expect(byId.get('sarson-ka-saag')?.bases).toEqual(['makki']);
    expect(dishes.filter((d) => d.bases.includes('makki')).map((d) => d.id)).toEqual(['sarson-ka-saag']);
  });

  it('carry no dalia (a sweet porridge at home, not a meal); one-pot night is khichdi, tehri or pulao', () => {
    const byId = new Map(dishes.map((d) => [d.id, d]));
    expect(dishes.some((d) => d.ingredients.some((x) => x.ingredient_id === 'dalia'))).toBe(false);
    for (const id of ['moong-dal-khichdi', 'veg-tehri', 'veg-pulao']) expect(byId.get(id)?.tags, id).toContain('one_pot');
  });

  it('make rajma and chole weekend specials, and rajma the North signature', () => {
    const byId = new Map(dishes.map((d) => [d.id, d]));
    for (const id of ['rajma', 'chole']) expect(byId.get(id)?.tags, id).toContain('special');
    expect(dishes.filter((d) => d.tags.includes('signature')).map((d) => d.id)).toEqual(['rajma']);
  });

  it('mark every breakfast dish sweet or not, and complete or not; incomplete ones say what they pair with', () => {
    const byId = new Map(dishes.map((d) => [d.id, d]));
    for (const d of dishes) {
      expect(d.breakfast !== undefined, d.id).toBe(d.meal_slots.includes('breakfast'));
      if (d.breakfast) expect((d.pairs_with ?? []).length > 0, `${d.id} pairs iff not standalone`).toBe(!d.breakfast.standalone);
      if (d.breakfast?.is_sweet) {
        // No dahi on the side of a sweet dish. Doi-chira and jolpan are curd dishes: the curd is the dish.
        expect(d.ingredients.some((x) => x.ingredient_id === 'curd' && x.qty_per_serving < 100), `${d.id} sweet with dahi`).toBe(false);
        expect(d.pairs_with ?? [], d.id).not.toContain('coconut-chutney');
        expect(d.pairs_with ?? [], d.id).not.toContain('green-chutney');
      }
    }
    for (const id of ['kanda-poha', 'upma', 'aloo-paratha']) expect(byId.get(id)?.breakfast?.standalone, id).toBe(true);
    for (const id of ['idli', 'plain-dosa', 'masala-dosa', 'besan-chilla', 'moong-dal-chilla']) expect(byId.get(id)?.breakfast?.standalone, id).toBe(false);
    expect(byId.get('idli')?.pairs_with).toEqual(['sambar', 'coconut-chutney']);
    expect(byId.get('besan-chilla')?.pairs_with).toEqual(['green-chutney']);
  });

  it('consume the rice slot exactly when a standalone is built on rice', () => {
    for (const d of dishes) {
      const riceBased = d.texture === 'standalone' && d.ingredients.some((x) => RICE_INGREDIENTS.has(x.ingredient_id)) && !RICE_TIFFINS.has(d.id);
      expect(d.counts_as_rice_meal, d.id).toBe(riceBased);
    }
    // Rice batter is not "rice as a base".
    expect(dishes.find((d) => d.id === 'idli')?.counts_as_rice_meal).toBe(false);
    expect(dishes.find((d) => d.id === 'masala-dosa')?.counts_as_rice_meal).toBe(false);
  });

  it('can each be placed in at least one of their meal slots', () => {
    // Rice never at breakfast, so a rice-only gravy must offer lunch or dinner.
    const placeable = (d: Dish, slot: MealSlot) =>
      slot === 'snack' ? d.texture === 'standalone'
        : d.texture === 'standalone'
          ? !(slot === 'breakfast' && d.counts_as_rice_meal)
          : d.bases.includes('roti') || slot !== 'breakfast' || d.bases.includes('puri') || d.bases.includes('bhatura');
    for (const d of dishes) {
      expect(d.meal_slots.length, d.id).toBeGreaterThan(0);
      expect(d.meal_slots.some((s) => placeable(d, s)), d.id).toBe(true);
      for (const s of d.meal_slots) expect(placeable(d, s), `${d.id} @ ${s}`).toBe(true);
    }
  });

  it('have a dish type consistent with their ingredients', () => {
    for (const d of dishes) {
      const ids = d.ingredients.map((x) => x.ingredient_id);
      const expected = ids.some((i) => MEAT.has(i)) ? 'nonveg' : ids.includes('eggs') ? 'egg' : 'veg';
      expect(d.type, d.id).toBe(expected);
    }
  });

  it('flag no_onion_garlic exactly when no onion or garlic is used', () => {
    for (const d of dishes) {
      const hasAllium = d.ingredients.some((x) => ALLIUM.has(x.ingredient_id));
      expect(d.no_onion_garlic, d.id).toBe(!hasAllium);
    }
  });

  it('have plausible prep times', () => {
    for (const d of recipes) {
      expect(d.prep_mins, d.id).toBeGreaterThanOrEqual(5);
      expect(d.prep_mins, d.id).toBeLessThanOrEqual(120);
    }
  });
});

// Sanity bands on every valid plate (dish × each allowed base kind). Wide on purpose: these catch
// unit slips (500 instead of 50, kg instead of g), not taste disagreements.
describe('per-serving plausibility', () => {
  type Plate = { label: string; recipes: { ingredients: Dish['ingredients'] }[] };
  const plates = dishes.filter((d) => !isSnack(d)).flatMap((d): Plate[] =>
    d.texture === 'standalone'
      ? [{ label: d.id, recipes: [d, ...(d.pairs_with ?? []).map((p) => accompaniments.find((a) => a.id === p)!)] }]
      : d.bases.flatMap((k) => bases.filter((b) => b.kind === k).map((b) => ({ label: `${d.id} + ${b.id}`, recipes: [d, b] }))),
  );

  it.each(plates.map((p) => [p.label, p] as const))('%s costs ₹8–₹150 and has 5–60 g protein', (_, p) => {
    const paise = p.recipes.reduce((s, r) => s + marginalServingPaise(r, prices), 0);
    const protein = p.recipes.reduce((s, r) => s + dishProteinPerServing(r, idx), 0);
    expect(paise).toBeGreaterThanOrEqual(800);
    expect(paise).toBeLessThanOrEqual(15000);
    expect(protein).toBeGreaterThanOrEqual(5);
    expect(protein).toBeLessThanOrEqual(60);
  });

  it.each(dishes.filter(isSnack).map((d) => [d.id, d] as const))('snack %s costs ₹3–₹60 and has at most 25 g protein', (_, d) => {
    const paise = marginalServingPaise(d, prices);
    expect(paise).toBeGreaterThanOrEqual(300);
    expect(paise).toBeLessThanOrEqual(6000);
    expect(dishProteinPerServing(d, idx)).toBeLessThanOrEqual(25);
  });
});

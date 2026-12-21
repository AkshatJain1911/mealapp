import { describe, expect, it } from 'vitest';
import { bases, dishes, ingredients, priceSeeds, indexIngredients, dishProteinPerServing, type Dish, type MealSlot } from './index';
import { marginalServingPaise } from './derive';
import { pricedIngredientIds } from './prices';

const idx = indexIngredients(ingredients);
const prices = new Map(priceSeeds.map((p) => [p.ingredient_id, p]));
const recipes = [...dishes, ...bases];
const MEAT = new Set(['chicken', 'fish']);
const ALLIUM = new Set(['onion', 'garlic']);
const RICE_INGREDIENTS = new Set(['rice', 'basmati-rice']);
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

  it('are all used by at least one dish or base', () => {
    const used = new Set(recipes.flatMap((d) => d.ingredients.map((x) => x.ingredient_id)));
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

describe('bases', () => {
  it('cover both kinds with unique ids', () => {
    expect(new Set(bases.map((b) => b.kind))).toEqual(new Set(['rice', 'roti']));
    expect(new Set(bases.map((b) => b.id)).size).toBe(bases.length);
  });
});

describe('dishes', () => {
  it('have exactly 47 dishes and ids unique across dishes and bases', () => {
    expect(dishes.length).toBe(47);
    const ids = recipes.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(ID);
  });

  it('cover the planned regional and dietary mix', () => {
    const count = (f: (d: Dish) => string) =>
      dishes.reduce<Record<string, number>>((acc, d) => ((acc[f(d)] = (acc[f(d)] ?? 0) + 1), acc), {});
    // By region of origin (regions[0]).
    expect(count((d) => d.regions[0]!)).toEqual({ north: 17, south: 11, west: 6, east: 6, northeast: 2, pan_indian: 5 });
    expect(count((d) => d.type)).toEqual({ veg: 33, egg: 5, nonveg: 9 });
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

  it('keep the confirmed rice-only and both-base pairings', () => {
    const byId = new Map(dishes.map((d) => [d.id, d]));
    for (const id of ['sambar', 'rasam', 'macher-jhol', 'masor-tenga']) expect(byId.get(id)?.bases, id).toEqual(['rice']);
    for (const id of ['dal-tadka', 'rajma', 'chole']) expect(byId.get(id)?.bases, id).toEqual(['rice', 'roti']);
  });

  it('consume the rice slot exactly when a standalone is built on rice', () => {
    for (const d of dishes) {
      const riceBased = d.texture === 'standalone' && d.ingredients.some((x) => RICE_INGREDIENTS.has(x.ingredient_id));
      expect(d.counts_as_rice_meal, d.id).toBe(riceBased);
    }
    // Rice batter is not "rice as a base".
    expect(dishes.find((d) => d.id === 'idli-sambar')?.counts_as_rice_meal).toBe(false);
    expect(dishes.find((d) => d.id === 'masala-dosa')?.counts_as_rice_meal).toBe(false);
  });

  it('can each be placed in at least one of their meal slots', () => {
    // Rice never at breakfast, so a rice-only gravy must offer lunch or dinner.
    const placeable = (d: Dish, slot: MealSlot) =>
      d.texture === 'standalone'
        ? !(slot === 'breakfast' && d.counts_as_rice_meal)
        : d.bases.includes('roti') || slot !== 'breakfast';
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
  const plates = dishes.flatMap((d) =>
    d.texture === 'standalone'
      ? [{ label: d.id, recipes: [d] }]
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
});

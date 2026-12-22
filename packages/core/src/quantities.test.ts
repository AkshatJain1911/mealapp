import { accompaniments, bases, dishes, ingredients, priceSeeds } from '@mealapp/data';
import { describe, expect, it } from 'vitest';
import { batchFor, buildCatalogue, eaterUnits, primaryGroup } from './index';

const cat = buildCatalogue(dishes, bases, ingredients, priceSeeds, accompaniments);
const FLAT = eaterUnits(['large', 'medium', 'medium']);

describe('batch sizes', () => {
  it('a pinch of tempering dal does not make a sabzi a dal', () => {
    for (const id of ['beans-poriyal', 'urulai-roast']) expect(primaryGroup(cat.dishes.get(id)!, cat)).toBe('vegetable');
    // Three people, lunch and dinner: well under a kilo of beans, not four.
    const beans = batchFor(cat.dishes.get('beans-poriyal')!, ['lunch', 'dinner'], FLAT, cat).quantities.get('french-beans')!;
    expect(beans).toBeGreaterThan(300);
    expect(beans).toBeLessThan(900);
  });

  it.each(dishes.map((d) => [d.id, d] as const))('%s is a sane amount of food for three people', (_, d) => {
    const b = batchFor(d, ['lunch', 'dinner'], FLAT, cat);
    const grams = [...b.quantities].reduce((s, [id, q]) => s + (cat.ingredients.get(id)!.base_unit === 'piece' ? 0 : q), 0);
    expect(grams / b.portions).toBeLessThan(500);
  });
});

// Prints every dish on its first allowed base: marginal cost per serving and derived protein.
// For eyeballing dataset honesty. Run: npm run report -w @mealapp/data
import { bases, dishes, ingredients, priceSeeds, indexIngredients, dishProteinPerServing } from '../src/index';
import { marginalServingPaise } from '../src/derive';

const idx = indexIngredients(ingredients);
const prices = new Map(priceSeeds.map((p) => [p.ingredient_id, p]));
const defaultBase = { roti: bases.find((b) => b.id === 'phulka')!, rice: bases.find((b) => b.id === 'plain-rice')!, puri: bases.find((b) => b.id === 'puri')!, makki: bases.find((b) => b.id === 'makki-roti')!, bhatura: bases.find((b) => b.id === 'bhatura')! };
const rs = (paise: number) => `₹${(paise / 100).toFixed(0)}`;

const rows = dishes.map((d) => {
  const kind = d.bases[0];
  const b = kind ? defaultBase[kind] : undefined;
  const cost = marginalServingPaise(d, prices) + (b ? marginalServingPaise(b, prices) : 0);
  const protein = dishProteinPerServing(d, idx) + (b ? dishProteinPerServing(b, idx) : 0);
  return { dish: d.name, texture: d.texture, bases: d.bases.join('/') || '—', type: d.type,
    'est ₹/serving': rs(cost), 'protein g': protein.toFixed(1), rice_slot: d.counts_as_rice_meal ? 'yes' : '', _c: cost };
});
console.table(rows.map(({ _c, ...r }) => r));
const costs = rows.map((r) => r._c).sort((a, b) => a - b);
console.log(`median ${rs(costs[Math.floor(costs.length / 2)]!)}  min ${rs(costs[0]!)}  max ${rs(costs.at(-1)!)}  (marginal ingredient cost, ESTIMATED prices)`);

// Prints a planned week for a sample household. Run: npm run sample -w @mealapp/core
// Dev output only: real user-facing copy goes through i18n.
import { bases, dishes, ingredients, priceSeeds } from '@mealapp/data';
import { buildCatalogue, eaterUnits, planWeek, ASSUMPTIONS, type Household } from '../src/index';

const cat = buildCatalogue(dishes, bases, ingredients, priceSeeds);
const household: Household = {
  id: 'sample', wa_number: '+910000000000',
  members: ['large', 'medium', 'small'],
  budget_per_person_weekly_paise: 1800_00,
  diet: 'veg', cuisines: ['north'], slots: ['breakfast', 'lunch', 'dinner'],
};
const seed = Number(process.argv[2] ?? 1);
const r = planWeek(household, cat, { week_of: '2027-01-04', seed });

const rs = (p: number) => `₹${Math.round(p / 100).toLocaleString('en-IN')}`;
const nameOf = (id: string) => cat.dishes.get(id)?.name ?? cat.bases.get(id)?.name ?? id;
const qty = (id: string, q: number) => {
  const u = cat.ingredients.get(id)!.base_unit;
  if (u === 'piece') return `${Math.round(q * 10) / 10} pc`;
  if (q < 1) return `<1 ${u}`;
  return q >= 1000 ? `${(q / 1000).toFixed(2)} ${u === 'g' ? 'kg' : 'L'}` : `${Math.round(q)} ${u}`;
};
const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

console.log(`\nHousehold: 3 people (large, medium, small = ${eaterUnits(household.members)} eater units), veg, North Indian, all meals`);
console.log(`Cereal regime: ${r.region}   Budget: ${rs(household.budget_per_person_weekly_paise)}/person/week = ${rs(r.budget.ceiling_paise)}/week   seed ${seed}\n`);

r.week.days.forEach((d, i) => {
  const parts = (['breakfast', 'lunch', 'dinner'] as const).map((s) => {
    const m = d.meals[s];
    if (!m) return '';
    const label = m.shape === 'standalone' ? nameOf(m.dish_id) : `${nameOf(m.dish_id)} + ${nameOf(m.base_id)}`;
    return `${s[0]!.toUpperCase()}: ${label}`;
  });
  console.log(`${DAY[i]} ${d.date}  ${parts.filter(Boolean).join('  |  ')}`);
  const c = r.cooking[i]!;
  const batches = c.batches.filter((b) => !b.slots.includes('breakfast')).map((b) => `${nameOf(b.dish_id)}` +
    (b.floor_applied ? ` (floor: cooked for ${b.cooked_for.toFixed(1)} portions, eaten ${b.portions.toFixed(2)})` : ''));
  if (batches.length) console.log(`      morning session: ${batches.join(' + ')}`);
});

const b = r.budget;
console.log(`\nWeek total ${rs(b.total_paise)} (ESTIMATE) against a ceiling of ${rs(b.ceiling_paise)}`);
console.log(`  perishables this week ${rs(r.grocery.weekly_paise)} + staples amortised ${rs(r.grocery.monthly_amortised_paise)}`);
if (b.status === 'within_budget') console.log(`  ✓ ${rs(b.under_budget_paise)} under budget`);
else console.log(`  ⚠ Couldn't fit under ${rs(b.ceiling_paise)}: the cheapest valid week is ${rs(b.over_budget_paise)} over.`);
console.log('  (Meals only: milk, curd and fruit are not in the plan yet. Prices unverified.)');
for (const w of r.warnings) console.log(`  ⚠ ${JSON.stringify(w)}`);

console.log('\nGrocery list (as-bought)');
for (const cadence of ['weekly', 'monthly'] as const) {
  console.log(cadence === 'weekly' ? '  This week — perishables:' : '  Monthly staples — used this week (cost = amortised share):');
  for (const l of r.grocery.lines.filter((x) => x.cadence === cadence)) {
    const name = cat.ingredients.get(l.ingredient_id)!.name;
    const buy = cadence === 'weekly' ? `buy ${l.packs} × ${qty(l.ingredient_id, l.pack_size)}` : `month: ${l.packs} × ${qty(l.ingredient_id, l.pack_size)}`;
    console.log(`    ${name.padEnd(26)} ${qty(l.ingredient_id, l.qty).padStart(9)}   ${buy.padEnd(22)} ${rs(l.cost_paise).padStart(6)}${l.volatile ? '  ~price varies by season' : ''}`);
  }
}
console.log(`\nAssumptions: ${ASSUMPTIONS.map((a) => a.id).join(', ')}`);

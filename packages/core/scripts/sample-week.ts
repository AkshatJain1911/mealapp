// Prints a planned week for a sample household. Run: npm run sample -w @mealapp/core [seed]
// Dev output only: real user-facing copy goes through i18n. Phrasing here mirrors what the app should say.
import { accompaniments, bases, dishes, ingredients, priceSeeds } from '@mealapp/data';
import {
  buildCatalogue, eaterUnits, isCarriedForward, planWeek, seasonOf, ASSUMPTIONS, PULSE_MEASURED_G_PER_DAY, type Household, type Meal, type MealSlot, type Theme,
} from '../src/index';

const cat = buildCatalogue(dishes, bases, ingredients, priceSeeds, accompaniments);
const household: Household = {
  id: 'sample', wa_number: '+910000000000',
  members: ['large', 'medium', 'small'],
  budget_per_person_weekly_paise: 1800_00,
  diet: 'veg', cuisines: ['north'], slots: ['breakfast', 'lunch', 'snack', 'dinner'],
};
const seed = Number(process.argv[2] ?? 1);
const WEEK_OF = '2026-12-28';
const r = planWeek(household, cat, { week_of: WEEK_OF, seed });

const rs = (p: number) => `₹${Math.round(p / 100).toLocaleString('en-IN')}`;
const nameOf = (id: string) => cat.dishes.get(id)?.name ?? cat.bases.get(id)?.name ?? cat.accompaniments.get(id)?.name ?? id;
const qty = (id: string, q: number) => {
  const u = cat.ingredients.get(id)!.base_unit;
  if (u === 'piece') return `${Math.round(q * 10) / 10} pc`;
  if (q < 1) return `<1 ${u}`;
  return q >= 1000 ? `${(q / 1000).toFixed(2)} ${u === 'g' ? 'kg' : 'L'}` : `${Math.round(q)} ${u}`;
};
const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const THEME: Record<Theme, string> = {
  dal: 'Dal-chawal day', one_pot: 'One-pot night', protein: 'Protein day', stuffed_paratha: 'Paratha night',
  fun: 'Fun night', special: 'Weekend special',
};
const SLOT: Record<MealSlot, string> = { breakfast: 'Breakfast', lunch: 'Lunch', snack: 'Evening', dinner: 'Dinner' };

const label = (m: Meal, carried: boolean): string => {
  switch (m.shape) {
    case 'thali': return `${nameOf(m.dal_id)} + ${nameOf(m.sabzi_id)} + ${nameOf(m.base_id)}`;
    case 'plate': return carried ? `${nameOf(m.dish_id)} (leftovers from lunch) + fresh ${nameOf(m.base_id)}` : `${nameOf(m.dish_id)} + ${nameOf(m.base_id)}`;
    case 'standalone': return nameOf(m.dish_id);
    case 'leftovers': return 'Leftovers night: nothing to cook or order';
  }
};

console.log(`\nHousehold: 3 people (large, medium, small = ${eaterUnits(household.members)} eater units), veg, North Indian, 4 meals a day`);
console.log(`Week of ${WEEK_OF} (${seasonOf(WEEK_OF)})   Cereal regime: ${r.region}   Budget: ${rs(household.budget_per_person_weekly_paise)}/person/week = ${rs(r.budget.ceiling_paise)}/week   seed ${seed}\n`);

const prepBefore = r.prep.filter((p) => p.evening_of < WEEK_OF);
for (const p of prepBefore) console.log(`Sunday evening, before the week: soak for Monday's ${p.slot} (${nameOf(p.dish_id)})\n`);

r.week.days.forEach((d, i) => {
  console.log(`${DAY[i]} ${d.date}${d.theme ? `  · ${THEME[d.theme]}` : ''}   (cooking ~${r.cooking[i]!.cook_mins} min)`);
  for (const slot of ['breakfast', 'lunch', 'snack', 'dinner'] as const) {
    const m = d.meals[slot];
    if (!m) continue;
    const sides = r.cooking[i]!.accompaniments.filter((a) => a.slot === slot).map((a) => nameOf(a.id).toLowerCase());
    console.log(`   ${SLOT[slot].padEnd(9)} ${label(m, isCarriedForward(d, slot))}${sides.length ? `  · with ${sides.join(', ')}` : ''}`);
    if (m.shape === 'leftovers') {
      const ideas = r.leftovers.find((l) => l.date === d.date)?.suggestion_ids ?? [];
      if (ideas.length) console.log(`             or, from what's already in the kitchen: ${ideas.map(nameOf).join(', ')}`);
    }
  }
  for (const p of r.prep.filter((x) => x.evening_of === d.date))
    console.log(`   Tonight   soak for tomorrow's ${SLOT[p.slot].toLowerCase()} (${nameOf(p.dish_id)})`);
  console.log('');
});

console.log(`Pulses ${r.intake.pulse_g_per_adult_day} g per adult per day (measured intake: HCES ${PULSE_MEASURED_G_PER_DAY.hces} g, NNMB ${PULSE_MEASURED_G_PER_DAY.nnmb} g)\n`);

const b = r.budget;
console.log(`Week total ${rs(b.total_paise)} (ESTIMATE) against a ceiling of ${rs(b.ceiling_paise)}`);
console.log(`  perishables this week ${rs(r.grocery.weekly_paise)} + staples amortised ${rs(r.grocery.monthly_amortised_paise)}`);
if (b.status === 'within_budget') console.log(`  ✓ ${rs(b.under_budget_paise)} under budget`);
else console.log(`  ⚠ Couldn't fit under ${rs(b.ceiling_paise)}: the cheapest valid week is ${rs(b.over_budget_paise)} over.`);
console.log('  (Meals, snacks and lunch sides. Milk for tea beyond the snack, fruit and eggs are not in the plan yet. Prices unverified.)');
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

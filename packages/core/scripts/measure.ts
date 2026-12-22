// Measures planner behaviour across seeds and households. Run: npx tsx packages/core/scripts/measure.ts [seeds]
// Dev output only.
import { accompaniments, bases, dishes, ingredients, isPulseCourse, priceSeeds } from '@mealapp/data';
import { buildCatalogue, mealDishIds, planWeek, type Household, type Meal } from '../src/index';

const cat = buildCatalogue(dishes, bases, ingredients, priceSeeds, accompaniments);
const SEEDS = Number(process.argv[2] ?? 20);
const base = { id: 'h', wa_number: '+91', members: ['large', 'medium', 'small'] as Household['members'], budget_per_person_weekly_paise: 1800_00, slots: ['breakfast', 'lunch', 'snack', 'dinner'] as Household['slots'] };
const HOUSEHOLDS: Record<string, Household> = {
  'north veg': { ...base, diet: 'veg', cuisines: ['north'] },
  'north nonveg': { ...base, diet: 'nonveg', cuisines: ['north'] },
  'punjab veg': { ...base, diet: 'veg', cuisines: ['north'], home_state: 'punjab' },
  'south veg': { ...base, diet: 'veg', cuisines: ['south'] },
  'south nonveg': { ...base, diet: 'nonveg', cuisines: ['south'] },
  'east veg': { ...base, diet: 'veg', cuisines: ['east'] },
  'east nonveg': { ...base, diet: 'nonveg', cuisines: ['east'] },
};
const WEEKS = { winter: '2026-12-28', june: '2027-06-14' };
const only = process.argv[3];

const avg = (xs: number[]) => (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2);
for (const [season, week_of] of Object.entries(WEEKS)) {
  console.log(`\n== ${season} (${week_of}), ${SEEDS} seeds ==`);
  console.log('household'.padEnd(14), 'relax/wk  repeat/wk variety/wk unmet/wk  pulse g (min-max)   rice/wk  kadhi/wk  kpakora/wk sambar+rasam/wk  saag-weeks  dal-lunch/wk  bfast-relax/wk');
  for (const [name, h] of Object.entries(HOUSEHOLDS)) {
    if (only && !name.includes(only)) continue;
    const relax: number[] = [], rep: number[] = [], vari: number[] = [], unmet: number[] = [], pulse: number[] = [], rice: number[] = [];
    const kadhi: number[] = [], kp: number[] = [], sr: number[] = [];
    let saag = 0;
    const dalLunch: number[] = [], bRelax: number[] = [];
    const unmetThemes = new Map<string, number>(), relaxFams = new Map<string, number>(), relaxDishes = new Map<string, number>();
    for (let seed = 1; seed <= SEEDS; seed++) {
      const r = planWeek(h, cat, { week_of, seed });
      const w = r.warnings;
      const relaxDays = new Set(w.filter((x) => x.code === 'repeat_cap_relaxed' || x.code === 'variety_cap_relaxed').map((x) => (x as { date: string }).date));
      relax.push(relaxDays.size);
      rep.push(w.filter((x) => x.code === 'repeat_cap_relaxed').length);
      vari.push(w.filter((x) => x.code === 'variety_cap_relaxed').length);
      for (const x of w) {
        if (x.code === 'theme_unmet') unmetThemes.set(x.theme, (unmetThemes.get(x.theme) ?? 0) + 1);
        if (x.code === 'variety_cap_relaxed') for (const f of x.families) relaxFams.set(f, (relaxFams.get(f) ?? 0) + 1);
        if (x.code === 'repeat_cap_relaxed') for (const f of x.dish_ids) relaxDishes.set(f, (relaxDishes.get(f) ?? 0) + 1);
      }
      unmet.push(w.filter((x) => x.code === 'theme_unmet').length);
      pulse.push(r.intake.pulse_g_per_adult_day);
      const meals = r.week.days.flatMap((d) => Object.values(d.meals) as Meal[]);
      rice.push(meals.filter((m) => (m.shape === 'thali' || m.shape === 'plate') && cat.bases.get(m.base_id)?.kind === 'rice' || (m.shape === 'standalone' && cat.dishes.get(m.dish_id)!.counts_as_rice_meal)).length);
      const ids = r.week.days.map((d) => new Set((Object.values(d.meals) as Meal[]).flatMap(mealDishIds)));
      const daysWith = (...dd: string[]) => ids.filter((s) => dd.some((x) => s.has(x))).length;
      kadhi.push(daysWith('kadhi'));
      kp.push(daysWith('kadhi-pakora'));
      sr.push(meals.flatMap(mealDishIds).filter((x) => x === 'sambar' || x === 'rasam').length);
      if (daysWith('sarson-ka-saag')) saag++;
      dalLunch.push(r.week.days.filter((d) => d.meals.lunch && mealDishIds(d.meals.lunch).some((id) => isPulseCourse(cat.dishes.get(id)!.course))).length);
      bRelax.push(w.filter((x) => (x.code === 'repeat_cap_relaxed' || x.code === 'variety_cap_relaxed') && (x as { slots?: string[] }).slots?.includes('breakfast')).length);
    }
    console.log(name.padEnd(14), avg(relax).padStart(8), avg(rep).padStart(9), avg(vari).padStart(10), avg(unmet).padStart(8),
      `${avg(pulse)} (${Math.min(...pulse)}-${Math.max(...pulse)})`.padStart(19), avg(rice).padStart(8), avg(kadhi).padStart(9), avg(kp).padStart(11), avg(sr).padStart(15), `${saag}/${SEEDS}`.padStart(11), avg(dalLunch).padStart(13), avg(bRelax).padStart(15));
    if (process.env.DETAIL) {
      console.log('   unmet themes:', JSON.stringify(Object.fromEntries(unmetThemes)));
      console.log('   relaxed families:', JSON.stringify(Object.fromEntries(relaxFams)));
      console.log('   relaxed dishes:', JSON.stringify(Object.fromEntries(relaxDishes)));
    }
  }
}

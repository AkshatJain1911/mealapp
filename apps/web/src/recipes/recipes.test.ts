import { describe, expect, it, vi } from 'vitest';
import { ingredientOf, quantityOf } from './match';
import { parseText, servesOf } from './parse';
import { findAmount, formatAmount, scaleLine, stepHasAmount } from './scale';
import { CATALOGUE, buildGroceryList } from '@/groceries/build-list';
import { catalogueIngredients } from '@/home/dishes';
import type { MyRecipe } from './types';
import { ingredientsOfFor, ownStepsFor, recipeForList, recipeIngredients } from './use';
import { mockInitialState, MOCK_HOUSEHOLD } from '@/plan/mock-data';
import type { PlanState } from '@/plan/types';
import type { Addon } from '@/store/doc';

// The design's fixed week, through the mock source: these tests are about the app's own logic.
vi.mock('@/plan/source', async () => ({ planSource: (await import('@/plan/mock-source')).mockPlanSource }));

/** The cook's WhatsApp message in Hindi, as the cook sheet makes it: the planner's day, plus what the household added. */
async function hindiMessage(plan: PlanState, day: number, recipes: Readonly<Record<string, MyRecipe>> = {}, addons: readonly Addon[] = []): Promise<string> {
  const { plannerSource } = await import('@/plan/planner-source');
  const { cookExtras } = await import('@/plan/view');
  const { cookMessage } = await import('@/plan/cook-message');
  const { cook } = await import('@/i18n/cook/hi');
  const menu = plannerSource.cookDay(plan, day);
  return cookMessage(menu, 'hi', cook, cookExtras(menu, day, recipes, addons));
}

describe('reading amounts', () => {
  it.each([
    ['2 cups rice', 2], ['1.5 kg atta', 1.5], ['1/2 tsp hing', 0.5], ['½ tsp hing', 0.5], ['1 1/2 cups dal', 1.5], ['1½ cup dal', 1.5],
    ['¾ cup curd', 0.75], ['२ कप चावल', 2], ['aadha chammach haldi', 0.5], ['dedh cup chawal', 1.5], ['ढाई कप पानी', 2.5],
    ['Rice - 2 cups', 2], ['Jeera: 1 tsp', 1], ['paav kilo paneer', 0.25],
  ])('%s → %d', (line, v) => {
    expect(findAmount(line)?.value).toBeCloseTo(v);
  });
  it('reads a range', () => {
    expect(findAmount('2-3 green chillies')).toMatchObject({ value: 2, to: 3 });
    expect(findAmount('2 to 3 green chillies')).toMatchObject({ value: 2, to: 3 });
  });
  it('finds no amount where there is none', () => {
    for (const l of ['Salt to taste', 'Hing', 'do this first', 'Pav bhaji masala']) expect(findAmount(l)).toBeNull();
  });
});

describe('adjusting a recipe to the household', () => {
  it('scales from the recipe’s people to the household’s', () => {
    expect(scaleLine('2 cups rice', 6, 3)).toBe('1 cup rice');
    expect(scaleLine('1 cup moong dal', 6, 3)).toBe('½ cup moong dal');
    expect(scaleLine('3 onions', 6, 3)).toBe('1½ onions');
    expect(scaleLine('1 onion', 2, 4)).toBe('2 onions');
    expect(scaleLine('2 tomatoes', 4, 2)).toBe('1 tomato');
    expect(scaleLine('1/2 tsp hing', 6, 3)).toBe('¼ tsp hing');
    expect(scaleLine('1 1/2 cups dal', 3, 2)).toBe('1 cup dal');
    expect(scaleLine('12 cups water', 6, 3)).toBe('6 cups water');
    expect(scaleLine('200 g paneer', 4, 3)).toBe('150 g paneer');
    expect(scaleLine('1/3 cup oil', 3, 3)).toBe('1/3 cup oil');
    expect(scaleLine('1 cup curd', 3, 1)).toBe('⅓ cup curd');
    expect(scaleLine('2-3 green chillies', 3, 6)).toBe('4-6 green chillies');
    expect(scaleLine('Rice - 2 cups', 4, 2)).toBe('Rice - 1 cup');
    expect(scaleLine('२ कप चावल', 4, 2)).toBe('1 कप चावल');
  });
  it('leaves “to taste”, a pinch and lines with no amount alone', () => {
    expect(scaleLine('Salt to taste', 6, 3)).toBe('Salt to taste');
    expect(scaleLine('1 tsp salt, or to taste', 6, 3)).toBe('1 tsp salt, or to taste');
    expect(scaleLine('A pinch of hing', 6, 3)).toBe('A pinch of hing');
    expect(scaleLine('namak swaad anusaar', 2, 4)).toBe('namak swaad anusaar');
    expect(scaleLine('Hing', 6, 3)).toBe('Hing');
  });
  it('rounds to quarters and thirds, never to nothing', () => {
    expect(formatAmount(0.5)).toBe('½');
    expect(formatAmount(1.25)).toBe('1¼');
    expect(formatAmount(0.66)).toBe('⅔');
    expect(formatAmount(0.1)).toBe('⅛');
    expect(formatAmount(2.95)).toBe('3');
    expect(formatAmount(133)).toBe('135');
  });
  it('spots an amount written inside a step, but not whistles or minutes', () => {
    expect(stepHasAmount('Add 2 cups water and salt.')).toBe(true);
    expect(stepHasAmount('Add ½ tsp haldi.')).toBe(true);
    expect(stepHasAmount('Chop 2 onions.')).toBe(true);
    expect(stepHasAmount('Cook for 5 whistles.')).toBe(false);
    expect(stepHasAmount('Simmer for 10 minutes.')).toBe(false);
    expect(stepHasAmount('Wash the rice and dal together.')).toBe(false);
  });
});

describe('sorting pasted text', () => {
  it('splits the design’s sample into ingredients and steps', () => {
    const r = parseText('For 4\n2 cups rice\n1 cup moong dal\nWash the rice and dal.\nCook for 4 whistles.');
    expect(r).toEqual({ serves: 4, ingredients: ['2 cups rice', '1 cup moong dal'], steps: ['Wash the rice and dal.', 'Cook for 4 whistles.'], unsure: [] });
  });

  it('handles headings, bullets, numbering and WhatsApp formatting', () => {
    const r = parseText([
      '*Maa ki khichdi*', '_Serves 6_', '', '*Ingredients:*', '• 2 cups rice', '• 1 cup moong dal', '- 2 tbsp ghee', '* Salt to taste', '',
      '*Method*', '1. Wash the rice and dal together.', '2) Heat ghee, add jeera.', '3. Cook for 5 whistles.',
    ].join('\n'));
    expect(r.serves).toBe(6);
    expect(r.ingredients).toEqual(['2 cups rice', '1 cup moong dal', '2 tbsp ghee', 'Salt to taste']);
    expect(r.steps).toEqual(['Wash the rice and dal together.', 'Heat ghee, add jeera.', 'Cook for 5 whistles.']);
  });

  it('reads a forwarded WhatsApp message with emoji', () => {
    const r = parseText('[12/03/24, 9:41 PM] Maa: 🍚 2 cups rice\n[12/03/24, 9:41 PM] Maa: 🔸 1 tsp jeera\n[12/03/24, 9:42 PM] Maa: 👉 Cook for 3 whistles');
    expect(r.ingredients).toEqual(['2 cups rice', '1 tsp jeera']);
    expect(r.steps).toEqual(['Cook for 3 whistles']);
  });

  it('reads Hinglish', () => {
    const r = parseText('4 logon ke liye\nSamagri:\n2 katori chawal\n1 katori moong dal\nHaldi\nNamak swaad anusaar\nBanane ka tarika:\nChawal aur dal dho lo.\nCooker mein ghee garam karo, jeera daalo.\nPaani daal ke 4 seeti lagao.');
    expect(r.serves).toBe(4);
    expect(r.ingredients).toEqual(['2 katori chawal', '1 katori moong dal', 'Haldi', 'Namak swaad anusaar']);
    expect(r.steps).toHaveLength(3);
  });

  it('reads Hindi', () => {
    const r = parseText('सामग्री:\n२ कप चावल\n१ कप मूंग दाल\nनमक स्वादानुसार\nविधि:\nचावल और दाल धो लें।\nकुकर में घी गरम करें।\nसीटी आने तक पकाएं।');
    expect(r.ingredients).toEqual(['२ कप चावल', '१ कप मूंग दाल', 'नमक स्वादानुसार']);
    expect(r.steps).toEqual(['चावल और दाल धो लें।', 'कुकर में घी गरम करें।', 'सीटी आने तक पकाएं।']);
  });

  it('sorts lines with no headings by what they look like', () => {
    const r = parseText('1 cup rice\nhing\nSalt to taste\nAdd the rice and water. Cook for 3 whistles.\nServe hot with papad.');
    expect(r.ingredients).toEqual(['1 cup rice', 'hing', 'Salt to taste']);
    expect(r.steps).toEqual(['Add the rice and water. Cook for 3 whistles.', 'Serve hot with papad.']);
  });

  it('reads a Hinglish numbered method, where the verb comes last', () => {
    const r = parseText('• 2 katori chawal\n• 1 katori moong dal\n• thoda sa pyaar\n\n1. Chawal aur dal dho lo.\n2. Cooker mein ghee garam karo, jeera daalo.\n3. 12 cups paani daal ke 5 seeti lagao.');
    expect(r.ingredients).toEqual(['2 katori chawal', '1 katori moong dal', 'thoda sa pyaar']);
    expect(r.steps).toEqual(['Chawal aur dal dho lo.', 'Cooker mein ghee garam karo, jeera daalo.', '12 cups paani daal ke 5 seeti lagao.']);
    expect(r.unsure).toEqual(['thoda sa pyaar']);
  });

  it('keeps a numbered ingredient list as ingredients', () => {
    expect(parseText('1. 2 cups rice\n2. 1 tsp jeera\n3. Fry the jeera.').ingredients).toEqual(['2 cups rice', '1 tsp jeera']);
  });

  it('does not cut “1 onion, chopped” in two', () => {
    expect(parseText('1 onion, chopped\n2 tomatoes, finely chopped\nFry the onion.').ingredients).toEqual(['1 onion, chopped', '2 tomatoes, finely chopped']);
  });

  it('splits a comma list of names and a long paragraph of method', () => {
    const r = parseText('Ingredients: rice, moong dal, ghee, jeera\nMethod: Wash the rice and dal together and soak for twenty minutes. Heat the ghee in a cooker and add the jeera. Add rice, dal and water. Cook for 5 whistles.');
    expect(r.ingredients).toEqual(['rice', 'moong dal', 'ghee', 'jeera']);
    expect(r.steps).toHaveLength(4);
  });

  it('marks a line it could not place as unsure, and keeps it', () => {
    const r = parseText('2 cups rice\nsomething from the market\nCook for 3 whistles.');
    expect(r.unsure).toEqual(['something from the market']);
    expect([...r.ingredients, ...r.steps]).toContain('something from the market');
  });

  it('reads how many people it is for', () => {
    expect(servesOf('Serves 4')).toBe(4);
    expect(servesOf('For 2 people')).toBe(2);
    expect(servesOf('6 log')).toBe(6);
    expect(servesOf('४ लोगों के लिए')).toBe(4);
    expect(servesOf('serves 40')).toBe(12);
    expect(servesOf('For the tadka')).toBeNull();
  });
});

describe('matching lines to the shopping list', () => {
  it.each([
    ['2 cups rice', 'rice'], ['1 cup moong dal', 'moong-dal'], ['1 tbsp mustard oil', 'mustard-oil'], ['1 tsp rai', 'mustard-seeds'],
    ['2 hari mirch', 'green-chilli'], ['1 tsp lal mirch', 'red-chilli-powder'], ['1 tsp dhaniya powder', 'coriander-powder'],
    ['Dhaniya for garnish', 'coriander-leaves'], ['1 tbsp kasuri methi', 'kasuri-methi'], ['आधा चम्मच हल्दी', 'turmeric'], ['100 g mushrooms', 'mushroom'],
    ['2 tbsp ghee', 'ghee'], ['Pav bhaji masala', 'pav-bhaji-masala'],
  ])('%s → %s', (line, id) => {
    expect(ingredientOf(line)).toBe(id);
  });
  it('leaves what it can’t place unmatched', () => {
    expect(ingredientOf('12 cups water')).toBeNull();
    expect(ingredientOf('1 tsp ajwain')).toBeNull();
  });
  it('turns amounts into the item’s unit', () => {
    expect(quantityOf('2 cups rice', 'rice', 'g')).toBeCloseTo(408);
    expect(quantityOf('2 tbsp ghee', 'ghee', 'ml')).toBe(30);
    expect(quantityOf('500 g paneer', 'paneer', 'g')).toBe(500);
    expect(quantityOf('1 kg atta', 'atta', 'g')).toBe(1000);
    expect(quantityOf('2 onions', 'onion', 'g')).toBe(200);
    expect(quantityOf('2 large onions', 'onion', 'g')).toBe(300);
    expect(quantityOf('3 eggs', 'eggs', 'piece')).toBe(3);
    expect(quantityOf('4 cloves garlic', 'garlic', 'g')).toBe(20);
    expect(quantityOf('1 inch ginger', 'ginger', 'g')).toBe(10);
    expect(quantityOf('1 bunch palak', 'spinach', 'g')).toBe(250);
    expect(quantityOf('1 tea spoon salt', 'salt', 'g')).toBeCloseTo(6);
  });
  it('never invents an amount that isn’t written', () => {
    expect(quantityOf('Salt to taste', 'salt', 'g')).toBeNull();
    expect(quantityOf('Hing', 'hing', 'g')).toBeNull();
    expect(quantityOf('1 packet noodles', 'hakka-noodles', 'g')).toBeNull();
  });
});

describe('a saved recipe, on and off', () => {
  const plan = mockInitialState();
  const household = MOCK_HOUSEHOLD;
  const khichdi = 'moong-dal-khichdi';
  const mine = (on: boolean): MyRecipe => ({
    dish_id: khichdi, serves: 6, on, saved_at: '2026-12-23T10:00:00.000Z',
    ingredients: ['2 cups rice', '1 cup moong dal', '2 tbsp ghee', '1 tsp jeera', '1/2 tsp hing', '200 g mushrooms', 'Salt to taste', '12 cups water'],
    steps: ['Wash the rice and dal together.', 'Heat ghee. Add jeera and hing.', 'Add 12 cups water. Cook for 5 whistles.'],
  });
  const ids = (recipes: Record<string, MyRecipe>) =>
    buildGroceryList(plan, household, undefined, { recipeFor: recipeForList(recipes) }).items.map((i) => i.id);

  it('is in the plan this test relies on', () => {
    expect(plan.week.days.some((d) => Object.values(d.meals).some((m) => m && 'dish_id' in m && m.dish_id === khichdi))).toBe(true);
  });

  it('changes the grocery list while on, and not while off', () => {
    expect(ids({})).not.toContain('mushroom');
    expect(ids({ [khichdi]: mine(true) })).toContain('mushroom');
    expect(ids({ [khichdi]: mine(false) })).not.toContain('mushroom');
  });

  it('changes the ingredients used for “what’s at home” while on', () => {
    expect(ingredientsOfFor({ [khichdi]: mine(true) })(khichdi)).toContain('mushroom');
    expect(ingredientsOfFor({ [khichdi]: mine(false) })(khichdi)).toEqual(catalogueIngredients(khichdi));
  });

  it('never makes up an amount: water is not bought, “to taste” takes the app’s salt', () => {
    const per = recipeIngredients(mine(true));
    const by = new Map(per.map((x) => [x.ingredient_id, x.qty_per_serving]));
    expect(by.get('rice')).toBeCloseTo(408 / 6);
    expect(by.get('mushroom')).toBeCloseTo(200 / 6);
    expect([...by.keys()]).not.toContain('water');
    const app = CATALOGUE.dishes.get(khichdi)!.ingredients.find((x) => x.ingredient_id === 'salt');
    if (app) expect(by.get('salt')).toBe(app.qty_per_serving);
  });

  it('cooks from it, adjusted to the household, with a note on a step that has an amount', () => {
    const own = ownStepsFor({ [khichdi]: mine(true) }, 3)(khichdi)!;
    expect(own.ingredients).toEqual(['1 cup rice', '½ cup moong dal', '1 tbsp ghee', '½ tsp jeera', '¼ tsp hing', '100 g mushrooms', 'Salt to taste', '6 cups water']);
    expect(own.steps[0]).toEqual({ text: 'Wash the rice and dal together.' });
    expect(own.steps[2]).toEqual({ text: 'Add 12 cups water. Cook for 5 whistles.', note: 'Amounts in this step are for 6 people.' });
    expect(ownStepsFor({ [khichdi]: mine(false) }, 3)(khichdi)).toBeNull();
    expect(ownStepsFor({ [khichdi]: { ...mine(true), serves: 3 } }, 3)(khichdi)!.steps[2]!.note).toBeUndefined();
  });

  it('goes to the cook with the day’s menu, while on', async () => {
    const day = plan.week.days.findIndex((d) => Object.values(d.meals).some((m) => m && 'dish_id' in m && m.dish_id === khichdi));
    const text = await hindiMessage(plan, day, { [khichdi]: mine(true) });
    expect(text).toContain('हमारी रेसिपी');
    expect(text).toContain('- ½ cup moong dal');
    expect(text).toContain('3. Add 12 cups water. Cook for 5 whistles. (यह मात्रा 6 लोगों के लिए है)');
    expect(await hindiMessage(plan, day, { [khichdi]: mine(false) })).not.toContain('हमारी रेसिपी');
  });
});

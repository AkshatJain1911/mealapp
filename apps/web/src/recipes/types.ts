/**
 * A household's own recipe for one dish. One per dish. While `on`, it is used everywhere that dish
 * appears (cooking steps, groceries, "what's at home", the cook's message), every week, until it is
 * switched off, replaced or removed. Switching it off keeps it saved.
 */
export interface MyRecipe {
  dish_id: string;
  /** How many people the recipe as written is for (1–12). Ingredients are scaled from this. */
  serves: number;
  /** As written, one per line: "2 cups rice", "Salt to taste". */
  ingredients: string[];
  /** As written, one per line. Amounts inside steps are never changed. */
  steps: string[];
  on: boolean;
  /** ISO time. */
  saved_at: string;
}

export const MAX_SERVES = 12;

export function isRecipe(v: unknown, id: string): v is MyRecipe {
  if (!v || typeof v !== 'object') return false;
  const r = v as Partial<MyRecipe>;
  const lines = (x: unknown) => Array.isArray(x) && x.every((l) => typeof l === 'string');
  return r.dish_id === id && Number.isInteger(r.serves) && r.serves! >= 1 && r.serves! <= MAX_SERVES &&
    lines(r.ingredients) && lines(r.steps) && r.steps!.length > 0 && typeof r.on === 'boolean' && typeof r.saved_at === 'string';
}

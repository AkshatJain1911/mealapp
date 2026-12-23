import type { LanguageCode } from '../first-run';

/** Everything the cook's message needs in one language. Each is its own chunk, loaded when it is picked. */
export interface CookCatalogue {
  text: Readonly<Record<CookText, string>>;
  /** Main ingredients only: one that isn't here (spices, oil, ginger) is left to the cook. */
  ingredients: Readonly<Record<string, string>>;
  /** Names by id. English and Hindi have none: the dataset already carries them. */
  dishes?: Readonly<Record<string, string>>;
  bases?: Readonly<Record<string, string>>;
  sides?: Readonly<Record<string, string>>;
  /** "Just me" plates and the household's own recipes. English is in cook-message.ts. */
  extra?: Readonly<Record<CookExtraText, string>>;
  /** A way of eating's note about one person's plate, by `way:dish`. English is in wants/placeholder.ts. */
  notes?: Readonly<Record<string, string>>;
}

export type CookExtraText =
  | 'extra.dish' | 'extra.no_og' | 'extra.note' | 'no_og' | 'recipe' | 'recipe.ingredients' | 'recipe.ingredients.one' | 'recipe.steps' | 'recipe.step_note';

export type CookText =
  | 'intro' | 'one' | 'other' | 'mins' | 'sides' | 'both' | 'reheat' | 'leftovers' | 'soak' | 'veg' | 'usual' | 'g' | 'kg' | 'ml';

const load: Readonly<Record<LanguageCode, () => Promise<{ cook: CookCatalogue }>>> = {
  en: () => import('./en'), hi: () => import('./hi'), ta: () => import('./ta'), te: () => import('./te'),
  bn: () => import('./bn'), mr: () => import('./mr'), kn: () => import('./kn'), gu: () => import('./gu'),
};

export const loadCookCatalogue = async (lang: LanguageCode): Promise<CookCatalogue> => (await load[lang]()).cook;

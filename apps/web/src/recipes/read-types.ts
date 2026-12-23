/** What reading a recipe photo returns. Shared by the server route and the recipe sheet. */

export interface ReadRecipe {
  /** Only when the page says so; never guessed. */
  serves: number | null;
  ingredients: string[];
  steps: string[];
  /** Lines the reader could not read with confidence, copied exactly as they appear above. */
  unsure: string[];
}

export type ReadError = 'blurry' | 'no_recipe' | 'too_large' | 'failed';

export type ReadOutcome = { ok: true; recipe: ReadRecipe; sample: boolean } | { ok: false; error: ReadError };

/** The photo after it is resized on the phone. */
export const READ_MAX_EDGE = 1568;
/** Bytes of image the route accepts, after resizing. */
export const READ_MAX_BYTES = 4 * 1024 * 1024;
/** A photo bigger than this is refused before it is even opened. */
export const PHOTO_MAX_BYTES = 25 * 1024 * 1024;
export const READ_MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type ReadMediaType = (typeof READ_MEDIA_TYPES)[number];

const MAX_LINES = 60;
const MAX_LINE = 240;

const lines = (v: unknown): string[] | null =>
  Array.isArray(v) && v.every((x) => typeof x === 'string')
    ? v.map((x: string) => x.replace(/\s+/g, ' ').trim().slice(0, MAX_LINE)).filter(Boolean).slice(0, MAX_LINES)
    : null;

/** Checks a reader's reply. Unsure lines that aren't in the recipe are dropped. */
export function asReadRecipe(v: unknown): ReadRecipe | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const ingredients = lines(o.ingredients);
  const steps = lines(o.steps);
  const unsure = lines(o.unsure ?? []);
  if (!ingredients || !steps || !unsure) return null;
  const serves = Number.isInteger(o.serves) && (o.serves as number) >= 1 ? Math.min(12, o.serves as number) : null;
  const all = new Set([...ingredients, ...steps]);
  return { serves, ingredients, steps, unsure: unsure.filter((u) => all.has(u)) };
}

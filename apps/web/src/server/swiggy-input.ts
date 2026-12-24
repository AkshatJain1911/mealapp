/** Checks on what a page sends to /api/swiggy. */
import type { CartLine, Want } from '@mealapp/providers';

const ID = /^[a-z0-9-]{1,60}$/;
const SKU = /^[\w.:-]{1,120}$/;
const MOST = 150;

const obj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const whole = (v: unknown, max: number): v is number => Number.isInteger(v) && (v as number) > 0 && (v as number) <= max;
const listOf = <T,>(v: unknown, is: (x: Record<string, unknown>) => boolean): T[] | null =>
  Array.isArray(v) && v.length > 0 && v.length <= MOST && v.every((x) => obj(x) && is(x)) ? (v as T[]) : null;

export const wantsOf = (v: unknown): Want[] | null =>
  listOf<Want>(v, (x) => typeof x.id === 'string' && ID.test(x.id) && typeof x.name === 'string' && x.name.length <= 80 &&
    (x.unit === 'g' || x.unit === 'ml' || x.unit === 'piece') && typeof x.amount === 'number' && x.amount > 0 && x.amount < 1_000_000);

export const linesOf = (v: unknown): CartLine[] | null =>
  listOf<CartLine>(v, (x) => typeof x.id === 'string' && ID.test(x.id) && typeof x.spin_id === 'string' && SKU.test(x.spin_id) &&
    typeof x.sku_id === 'string' && SKU.test(x.sku_id) && whole(x.count, 99));

export const skusOf = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && SKU.test(x)).slice(0, MOST) : [];

export async function bodyOf(req: Request): Promise<Record<string, unknown> | null> {
  const text = await req.text();
  if (text.length > 60_000) return null;
  try {
    const v: unknown = JSON.parse(text);
    return obj(v) ? v : null;
  } catch {
    return null;
  }
}

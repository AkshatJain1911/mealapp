/**
 * This week's ticks, quantities, basics, sabziwala choice and chosen app, in localStorage. A new week
 * starts fresh. When the plan changes, only items still on the list keep theirs. Storage can throw
 * (disabled, private modes, quota): then they live in memory for this visit.
 */
import type { Picks } from './compare';
import type { StoreId } from './store/types';
import type { GroceryList } from './types';

const KEY = 'mealapp.groceries.v1';

export interface Saved {
  week_of: string;
  picks: Picks;
  store: StoreId | null;
}

let memory: Saved | null = null;

function storage(): Storage | null {
  try {
    const s = window.localStorage;
    s.setItem(`${KEY}.probe`, '1');
    s.removeItem(`${KEY}.probe`);
    return s;
  } catch {
    return null;
  }
}

const isFlags = (v: unknown): v is Record<string, true> => !!v && typeof v === 'object' && Object.values(v).every((x) => x === true);
const isCounts = (v: unknown): v is Record<string, number> =>
  !!v && typeof v === 'object' && Object.values(v).every((x) => Number.isInteger(x) && (x as number) >= 1 && (x as number) <= 99);

function valid(raw: unknown, weekOf: string): raw is Saved {
  if (!raw || typeof raw !== 'object') return false;
  const r = raw as Partial<Saved>;
  const p = r.picks as Partial<Picks> | undefined;
  return r.week_of === weekOf && !!p && isFlags(p.off) && isCounts(p.qty) && isFlags(p.basics) && typeof p.local === 'boolean' &&
    (r.store === null || typeof r.store === 'string');
}

export function loadGroceries(weekOf: string, stores: readonly StoreId[]): { picks: Picks; store: StoreId | null } {
  const empty = { picks: { off: {}, qty: {}, basics: {}, local: false }, store: null };
  const s = storage();
  let raw: unknown = memory;
  if (s) {
    try {
      raw = JSON.parse(s.getItem(KEY) ?? 'null');
    } catch {
      raw = null;
    }
  }
  if (!valid(raw, weekOf)) return empty;
  return { picks: raw.picks, store: raw.store && stores.includes(raw.store) ? raw.store : null };
}

const keep = <T>(o: Readonly<Record<string, T>>, ids: ReadonlySet<string>): Record<string, T> =>
  Object.fromEntries(Object.entries(o).filter(([k]) => ids.has(k)));

/** Saves this week's choices, keeping only items that are on the list now. */
export function saveGroceries(list: GroceryList, picks: Picks, store: StoreId | null): void {
  const ids = new Set([...list.items, ...list.basics].map((i) => i.id));
  const saved: Saved = {
    week_of: list.week_of,
    picks: { off: keep(picks.off, ids), qty: keep(picks.qty, ids), basics: keep(picks.basics, ids), local: picks.local },
    store,
  };
  memory = saved;
  try {
    storage()?.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Quota or a revoked permission: the in-memory copy carries this visit.
  }
}

export function clearGroceries(): void {
  memory = null;
  try {
    storage()?.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}

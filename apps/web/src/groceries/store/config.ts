/**
 * Which apps the grocery screen compares, and the mock switches. One to three apps; the layout
 * follows the count.
 *
 *  NEXT_PUBLIC_GROCERY_STORES=swiggy,zepto   build-time setting (default: all three)
 *  /groceries?stores=swiggy                  per visit, for checking the 1- and 2-app layouts
 *  /groceries?sim=slow,fail-blinkit,fail-all,runout   make the mocks misbehave
 *  /groceries?list=reference                 the design's fixed list and prices (screenshot checks)
 */
import { createMockProvider, type MockSim } from './mock';
import type { StoreId, StoreProvider } from './types';

export const ALL_STORES: readonly StoreId[] = ['swiggy', 'blinkit', 'zepto'];

export function parseStores(raw: string | null | undefined): StoreId[] | null {
  if (!raw) return null;
  const ids = raw.split(',').map((s) => s.trim()).filter((s): s is StoreId => (ALL_STORES as readonly string[]).includes(s));
  return ids.length ? [...new Set(ids)] : null;
}

export interface GroceryConfig {
  stores: StoreId[];
  sim: MockSim & { runOutFirstOf?: readonly string[] };
  reference: boolean;
}

/** The setting, then any per-visit override from the query string. */
export function groceryConfig(search: string): GroceryConfig {
  const q = new URLSearchParams(search);
  const stores = parseStores(q.get('stores')) ?? parseStores(process.env.NEXT_PUBLIC_GROCERY_STORES) ?? [...ALL_STORES];
  const sims = new Set((q.get('sim') ?? '').split(',').map((s) => s.trim()).filter(Boolean));
  const fail = new Set<StoreId>(sims.has('fail-all') ? ALL_STORES : ALL_STORES.filter((id) => sims.has(`fail-${id}`)));
  return {
    stores,
    reference: q.get('list') === 'reference',
    sim: {
      ...(sims.has('slow') ? { latency: 2500 } : {}),
      ...(fail.size ? { fail } : {}),
      // Paneer runs out mid-fill; with no paneer on the list, the third item does.
      ...(sims.has('runout') ? { runOutFirstOf: ['paneer', 'ref:paneer'] } : {}),
    },
  };
}

/** Mock providers for now. A real adapter for an app replaces its mock here, and nothing else changes. */
export function createProviders(cfg: GroceryConfig, itemIds: readonly string[]): StoreProvider[] {
  const pick = cfg.sim.runOutFirstOf?.find((id) => itemIds.includes(id)) ?? (cfg.sim.runOutFirstOf ? itemIds[2] : undefined);
  const runOut = pick ? new Set([pick]) : undefined;
  return cfg.stores.map((id) => createMockProvider(id, { ...cfg.sim, ...(runOut ? { runOut } : {}) }));
}

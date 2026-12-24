/**
 * Which apps the grocery screen uses. Only Instamart, live (founder's decision, Dec 2026: no other app has
 * an API). The rest of the code still takes one to three, so another can be switched on in LIVE_STORES.
 *
 * Mock stores, which show no prices, only when asked for:
 *  /groceries?stores=swiggy                  try the page and the cart without a Swiggy account
 *  /groceries?stores=swiggy,zepto            the 2- and 3-app layouts
 *  /groceries?sim=slow,fail-blinkit,fail-all,runout   make the mocks misbehave
 *  /groceries?list=reference                 the design's fixed list and prices (screenshot checks)
 */
import { createInstamart } from './instamart';
import { createMockProvider, type MockSim } from './mock';
import type { StoreId, StoreProvider } from './types';

export const ALL_STORES: readonly StoreId[] = ['swiggy', 'blinkit', 'zepto'];

/** The apps the product offers. */
export const LIVE_STORES: readonly StoreId[] = ['swiggy'];

export function parseStores(raw: string | null | undefined): StoreId[] | null {
  if (!raw) return null;
  const ids = raw.split(',').map((s) => s.trim()).filter((s): s is StoreId => (ALL_STORES as readonly string[]).includes(s));
  return ids.length ? [...new Set(ids)] : null;
}

export interface GroceryConfig {
  stores: StoreId[];
  mock: boolean;
  sim: MockSim & { runOutFirstOf?: readonly string[] };
  reference: boolean;
}

export function groceryConfig(search: string): GroceryConfig {
  const q = new URLSearchParams(search);
  const mock = q.has('stores') || q.has('sim') || q.get('list') === 'reference';
  const stores = (mock ? parseStores(q.get('stores')) : null) ?? [...LIVE_STORES];
  const sims = new Set((q.get('sim') ?? '').split(',').map((s) => s.trim()).filter(Boolean));
  const fail = new Set<StoreId>(sims.has('fail-all') ? ALL_STORES : ALL_STORES.filter((id) => sims.has(`fail-${id}`)));
  return {
    stores,
    mock,
    reference: q.get('list') === 'reference',
    sim: {
      ...(sims.has('slow') ? { latency: 2500 } : {}),
      ...(fail.size ? { fail } : {}),
      // Paneer runs out mid-fill; with no paneer on the list, the third item does.
      ...(sims.has('runout') ? { runOutFirstOf: ['paneer', 'ref:paneer'] } : {}),
    },
  };
}

export function createProviders(cfg: GroceryConfig, itemIds: readonly string[]): StoreProvider[] {
  if (!cfg.mock) return [createInstamart()];
  const pick = cfg.sim.runOutFirstOf?.find((id) => itemIds.includes(id)) ?? (cfg.sim.runOutFirstOf ? itemIds[2] : undefined);
  const runOut = pick ? new Set([pick]) : undefined;
  return cfg.stores.map((id) => createMockProvider(id, { ...cfg.sim, ...(runOut ? { runOut } : {}) }));
}

/**
 * Which apps the grocery screen uses. Instamart, live, is the only one that can be; Blinkit and Zepto
 * are shown empty until they can (founder decision, Dec 2026).
 *
 * Mock stores with the design's sample prices, labelled as such, only when asked for:
 *  /groceries?stores=swiggy,zepto            the 1-, 2- and 3-app layouts
 *  /groceries?sim=slow,fail-blinkit,fail-all,runout   make the mocks misbehave
 *  /groceries?list=reference                 the design's fixed list and prices (screenshot checks)
 */
import { createInstamart } from './instamart';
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
  /** Shown, but not to be had yet. */
  soon: { id: StoreId; name: string }[];
  mock: boolean;
  sim: MockSim & { runOutFirstOf?: readonly string[] };
  reference: boolean;
}

export function groceryConfig(search: string): GroceryConfig {
  const q = new URLSearchParams(search);
  const mock = q.has('stores') || q.has('sim') || q.get('list') === 'reference';
  const stores = mock ? parseStores(q.get('stores')) ?? [...ALL_STORES] : (['swiggy'] satisfies StoreId[]);
  const sims = new Set((q.get('sim') ?? '').split(',').map((s) => s.trim()).filter(Boolean));
  const fail = new Set<StoreId>(sims.has('fail-all') ? ALL_STORES : ALL_STORES.filter((id) => sims.has(`fail-${id}`)));
  return {
    stores,
    soon: mock ? [] : [{ id: 'blinkit', name: 'Blinkit' }, { id: 'zepto', name: 'Zepto' }],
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

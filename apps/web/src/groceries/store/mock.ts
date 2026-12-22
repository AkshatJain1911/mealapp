/**
 * MOCK stores: Instamart, Blinkit and Zepto with the design's sample prices. No network, no login, no
 * scraping. Every number here is a placeholder from design/groceries-reference.html.
 *
 * How an item is priced:
 *  1. In the reference list (`ref:…` ids): the design's price, exactly.
 *  2. An ingredient the design prices (potatoes ₹94 for 3 kg at Instamart): the design's rate per
 *     kg (or per piece, or per litre), times the item's packs, to the rupee.
 *  3. Anything else: the dataset's estimated pack price times a store factor taken from the design
 *     (Blinkit runs about 6% above Instamart, Zepto about 3% below).
 */
import { REFERENCE_PRICES, type RefPrices } from '../reference-list';
import type { CartItem, FillEvent, FillResult, QuoteItem, StoreId, StoreProvider, StoreQuote } from './types';

interface StoreSpec {
  id: StoreId;
  name: string;
  /** Column in the design's price triples. */
  col: 0 | 1 | 2;
  eta: number;
  handling_paise: number;
  factor: number;
}

export const MOCK_STORES: Readonly<Record<StoreId, StoreSpec>> = {
  swiggy: { id: 'swiggy', name: 'Instamart', col: 0, eta: 14, handling_paise: 1200, factor: 1 },
  blinkit: { id: 'blinkit', name: 'Blinkit', col: 1, eta: 11, handling_paise: 1500, factor: 1.06 },
  zepto: { id: 'zepto', name: 'Zepto', col: 2, eta: 9, handling_paise: 1300, factor: 0.97 },
};

/** ₹30 delivery under ₹199 of goods, from the design. */
const DELIVERY_PAISE = 3000;
const FREE_FROM_PAISE = 19900;
/** One item every 90 ms while the cart fills, as in the design. */
export const FILL_STEP_MS = 90;

/** The design's prices for an amount of an ingredient: [amount in base units, prices in rupees]. */
const RATES: Readonly<Record<string, readonly [number, RefPrices]>> = {
  potato: [3000, [94, 99, 78]],
  onion: [3000, [102, 108, 86]],
  tomato: [2000, [88, 96, 90]],
  cauliflower: [1800, [96, 105, 86]],
  'methi-leaves': [300, [44, 50, 42]],
  cabbage: [700, [34, 38, 32]],
  'green-peas': [750, [66, 72, 54]],
  'mustard-greens': [1000, [64, 72, null]],
  spinach: [250, [28, 31, 25]],
  'moong-whole': [200, [34, 38, 35]],
  milk: [7000, [504, 504, 504]],
  curd: [3000, [237, 249, 246]],
  paneer: [400, [178, 190, 186]],
  atta: [5000, [262, 279, 281]],
  rice: [2000, [196, 210, 212]],
  'toor-dal': [500, [92, 98, 99]],
  'moong-dal': [1000, [128, 135, 138]],
  'masoor-dal': [500, [62, 66, 67]],
  rajma: [500, [88, 93, 94]],
  besan: [500, [58, 62, 63]],
  'soya-chunks': [200, [48, 50, 51]],
  poha: [500, [42, 45, 45]],
  rava: [500, [32, 34, 35]],
  'makki-atta': [500, [44, 48, 48]],
  sattu: [500, [78, 84, 85]],
  makhana: [100, [118, 129, 126]],
  peanuts: [500, [84, 89, 88]],
  'roasted-chana': [200, [46, 49, 49]],
  'hakka-noodles': [300, [54, 57, 53]],
  oil: [1000, [158, 164, 163]],
  ghee: [200, [148, 152, 154]],
  tea: [250, [142, 145, 146]],
  sugar: [1000, [52, 54, 54]],
  salt: [1000, [28, 28, 28]],
  'cumin-seeds': [100, [54, 57, 58]],
  turmeric: [100, [32, 34, 34]],
  'red-chilli-powder': [100, [46, 48, 49]],
  'coriander-powder': [100, [36, 38, 38]],
  'garam-masala': [50, [44, 46, 47]],
};

/** Price of an item's suggested amount at a store, in paise (whole rupees), or null if not sold. */
export function mockPrice(store: StoreSpec, item: QuoteItem & { seed_pack_paise?: number | null }): number | null {
  const ref = REFERENCE_PRICES.get(item.id);
  if (ref) {
    const r = ref[store.col];
    return r === null ? null : r * 100;
  }
  const rate = RATES[item.id];
  if (rate) {
    const r = rate[1][store.col];
    return r === null ? null : Math.max(1, Math.round((r * item.packs * item.pack_size) / rate[0])) * 100;
  }
  if (item.seed_pack_paise == null) return null;
  return Math.max(1, Math.round((item.seed_pack_paise * item.packs * store.factor) / 100)) * 100;
}

/** Ways to make the mocks misbehave, for checking the screen's other states. */
export interface MockSim {
  /** Quotes take this long (ms). */
  latency?: number;
  /** These stores' quotes fail. */
  fail?: ReadonlySet<StoreId>;
  /** These items run out while the cart fills. */
  runOut?: ReadonlySet<string>;
}

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Aborted', 'AbortError'));
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => { clearTimeout(t); reject(new DOMException('Aborted', 'AbortError')); }, { once: true });
  });

export type PricedQuoteItem = QuoteItem & { seed_pack_paise?: number | null };

export function createMockProvider(id: StoreId, sim: MockSim = {}): StoreProvider {
  const spec = MOCK_STORES[id];
  return {
    id,
    name: spec.name,
    canAutomate: id === 'swiggy',
    sample: true,
    async getQuote(items: readonly PricedQuoteItem[], opts) {
      await wait(sim.latency ?? 380 + spec.col * 140, opts?.signal);
      if (sim.fail?.has(id)) throw new Error(`${spec.name} didn't answer (simulated)`);
      const prices: Record<string, number> = {};
      const unavailable: string[] = [];
      for (const it of items) {
        const p = mockPrice(spec, it);
        if (p === null) unavailable.push(it.id);
        else prices[it.id] = p;
      }
      const quote: StoreQuote = {
        store: id,
        checked_at: new Date().toISOString(),
        delivery_mins: spec.eta,
        prices,
        unavailable,
        fees: { handling_paise: spec.handling_paise, delivery_paise: DELIVERY_PAISE, free_delivery_from_paise: FREE_FROM_PAISE },
      };
      return quote;
    },
    async fillCart(items: readonly CartItem[], { signal, onItem }) {
      const out: FillResult = { added: [], out_of_stock: [], cancelled: false };
      for (const it of items) {
        try {
          await wait(FILL_STEP_MS, signal);
        } catch {
          return { ...out, cancelled: true };
        }
        const e: FillEvent = { id: it.id, status: sim.runOut?.has(it.id) ? 'out_of_stock' : 'added' };
        (e.status === 'added' ? out.added : out.out_of_stock).push(it.id);
        onItem(e);
      }
      return out;
    },
  };
}

/**
 * Instamart, live: prices and the cart come from the user's own Swiggy account through this app's
 * server (/api/swiggy). Until they connect it there are no prices, and none are made up.
 */
import { StoreNeeds, type FillResult, type QuoteItem, type StoreAddress, type StoreProvider, type StoreQuote } from './types';

/** On a phone with the app this opens Instamart; elsewhere, its website. The cart is the user's own, so it is there in both. */
export const INSTAMART_URL = 'https://www.swiggy.com/instamart/';

/** The skus this app last put in the cart, so filling it again replaces them and leaves the user's own things alone. */
const MINE_KEY = 'mealapp.instamart.skus';

export class CartError extends Error {
  constructor(readonly why: 'other_address' | 'refused' | 'failed') {
    super(why);
  }
}

async function ask(path: string, body: unknown, signal?: AbortSignal): Promise<Record<string, unknown>> {
  const res = await fetch(`/api/swiggy/${path}`, {
    ...(body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    ...(signal ? { signal } : {}),
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (res.status === 401) throw new StoreNeeds('connect');
  if (res.status === 409 && json.need === 'address') throw new StoreNeeds('address', json.addresses as StoreAddress[]);
  if (!res.ok) throw new CartError(json.error === 'other_address' || json.error === 'refused' ? json.error : 'failed');
  return json;
}

function readMine(): string[] {
  try {
    const v: unknown = JSON.parse(window.localStorage.getItem(MINE_KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
function writeMine(skus: readonly string[]): void {
  try {
    window.localStorage.setItem(MINE_KEY, JSON.stringify(skus));
  } catch {
    // Storage blocked: filling again would then add to what is there.
  }
}

/** Swiggy's sign-in page, then back here. A page load, not a route change. */
export function connectInstamart(back: string): void {
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- an API route that redirects to Swiggy
  window.location.assign(`/api/swiggy/connect?back=${encodeURIComponent(back)}`);
}
export async function disconnectInstamart(): Promise<void> {
  writeMine([]);
  await ask('disconnect', {}).catch(() => undefined);
}
export const instamartAddresses = async (signal?: AbortSignal): Promise<{ addresses: StoreAddress[]; use: string | null }> =>
  (await ask('addresses', undefined, signal)) as unknown as { addresses: StoreAddress[]; use: string | null };
export const setInstamartAddress = async (id: string): Promise<void> => {
  await ask('addresses', { id });
};

export function createInstamart(): StoreProvider {
  return {
    id: 'swiggy',
    name: 'Instamart',
    canAutomate: true,
    sample: false,
    async getQuote(items: readonly QuoteItem[], opts) {
      const wants = items.map((i) => ({ id: i.id, name: i.name, unit: i.unit, amount: i.amount ?? i.packs * i.pack_size }));
      return (await ask('quote', { items: wants }, opts?.signal)).quote as StoreQuote;
    },
    async fillCart(items, { signal, onItem }) {
      const lines = items.flatMap((i) => (i.line ? [{ id: i.id, spin_id: i.line.spin_id, sku_id: i.line.sku_id, count: Math.min(99, i.line.count) }] : []));
      const r = (await ask('cart', { items: lines, mine: readMine() }, signal)) as unknown as Omit<FillResult, 'cancelled'>;
      writeMine(lines.map((l) => l.sku_id));
      // Instamart takes the list in one go, so every answer is in at once.
      const got = new Set(r.added);
      for (const l of lines) onItem({ id: l.id, status: got.has(l.id) ? 'added' : 'out_of_stock' });
      return { ...r, cancelled: false };
    },
  };
}

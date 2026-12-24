/**
 * Instamart, for one signed-in user: their saved addresses, live prices for a shopping list, and their
 * own cart. It never places an order: paying happens in Instamart.
 */
import { pick, searchFor, type Match, type SearchProduct, type Want } from './match';
import { SwiggyError, callTool, type CallOptions } from './mcp';

export interface Address {
  id: string;
  /** "Home". */
  label: string;
  line: string;
}

export interface Priced {
  matches: Record<string, Match>;
  /** Not sold there now, or nothing that is clearly the ingredient. */
  unavailable: string[];
}

export interface CartLine {
  id: string;
  spin_id: string;
  sku_id: string;
  count: number;
}

export interface Filled {
  added: string[];
  out_of_stock: string[];
  /** In the cart, but fewer than asked for. */
  reduced: string[];
  /** Things already in the cart, still there. */
  kept: number;
  /** Swiggy's own bill, as it writes it: "₹1,245". */
  to_pay: string | null;
}

type Json = Record<string, unknown>;
const list = (v: unknown): Json[] => (Array.isArray(v) ? v.filter((x): x is Json => typeof x === 'object' && x !== null) : []);
const str = (v: unknown): string => (typeof v === 'string' ? v : '');

/** Their saved addresses, and the one to use when it is clear which. */
export async function getAddresses(o: CallOptions): Promise<{ addresses: Address[]; use: string | null }> {
  const d = await callTool('get_addresses', {}, o);
  const addresses = list(d.addresses).filter((a) => str(a.id)).map((a) => ({
    id: str(a.id), label: str(a.addressTag) || str(a.addressCategory) || str(a.addressLine).split(',')[0]!.trim(), line: str(a.addressLine),
  }));
  return { addresses, use: addresses.length === 1 ? addresses[0]!.id : null };
}

// ─── Prices ───────────────────────────────────────────────────────────────────────────────────

/** Searches at once: enough to be quick, few enough to be a polite guest. */
const AT_ONCE = 2;
const KEEP_MS = 10 * 60_000;
const KEEP_MOST = 400;
/** Search results by address and query, in memory only, so going back to the list doesn't search again. */
const seen = new Map<string, { at: number; products: SearchProduct[] }>();

async function search(query: string, addressId: string, o: CallOptions): Promise<SearchProduct[]> {
  const key = `${o.base ?? ''}|${addressId}|${query}`;
  const had = seen.get(key);
  if (had && Date.now() - had.at < KEEP_MS) return had.products;
  const d = await callTool('search_products', { addressId, query }, o);
  const products = list(d.products) as unknown as SearchProduct[];
  seen.delete(key);
  seen.set(key, { at: Date.now(), products });
  if (seen.size > KEEP_MOST) seen.delete(seen.keys().next().value!);
  return products;
}

export async function priceList(wants: readonly Want[], addressId: string, o: CallOptions): Promise<Priced> {
  const found = new Map<string, Match | null>();
  let answered = 0;
  let failed: unknown = null;
  const queue = [...wants];
  // The first failure stops the rest: half a list of prices would give a wrong total.
  const stop = new AbortController();
  const signal = o.signal ? AbortSignal.any([o.signal, stop.signal]) : stop.signal;
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, wants.length) }, async () => {
    for (let w = queue.shift(); w; w = queue.shift()) {
      try {
        const products = await search(searchFor(w), addressId, { ...o, signal });
        answered++;
        found.set(w.id, pick(w, products));
      } catch (e) {
        // One search Instamart can't answer is one item missing; anything else is a real failure.
        if (e instanceof SwiggyError && e.kind === 'tool' && !/address|serviceab/i.test(e.message)) {
          found.set(w.id, null);
          failed = e;
          continue;
        }
        stop.abort(e);
        throw e;
      }
    }
  }));
  // Not one search worked: that is Instamart failing, not a shop with nothing in it.
  if (failed && !answered) throw failed;
  const matches: Record<string, Match> = {};
  const unavailable: string[] = [];
  for (const w of wants) {
    const m = found.get(w.id);
    if (m) matches[w.id] = m;
    else unavailable.push(w.id);
  }
  return { matches, unavailable };
}

// ─── The cart ─────────────────────────────────────────────────────────────────────────────────

export class OtherAddressError extends Error {}

const skuOf = (i: Json) => str(i.skuId) || str(i.spinId);

/**
 * Puts the lines in the user's cart. Instamart replaces the whole cart with what it is sent, so what is
 * already there is read first and sent back with it; `mine` (skus this app put in before) is not, so an
 * item unticked since then goes.
 */
export async function fillCart(lines: readonly CartLine[], addressId: string, mine: readonly string[], o: CallOptions): Promise<Filled> {
  const before = await callTool('get_cart', {}, o).catch((e: unknown): Json => {
    // An empty cart can come back as an error.
    if (e instanceof SwiggyError && e.kind === 'tool' && /empty|no cart|not found|absent|expired|abandon/i.test(e.message)) return {};
    throw e;
  });
  const ours = new Set([...lines.map((l) => l.sku_id), ...mine]);
  const others = (before.cartAbsent === true ? [] : list(before.items)).filter((i) => !ours.has(skuOf(i)) && i.isInStockAndAvailable !== false && Number(i.quantity) > 0);
  const at = str((before.selectedAddressDetails as Json | undefined)?.id);
  if (others.length && at && at !== addressId) throw new OtherAddressError();

  const bySku = new Map<string, { spinId: string; skuId: string; quantity: number }>();
  for (const i of others) bySku.set(skuOf(i), { spinId: str(i.spinId), skuId: str(i.skuId), quantity: Number(i.quantity) });
  for (const l of lines) bySku.set(l.sku_id, { spinId: l.spin_id, skuId: l.sku_id, quantity: (bySku.get(l.sku_id)?.quantity ?? 0) + l.count });
  const sent = await callTool('update_cart', { selectedAddressId: addressId, items: [...bySku.values()] }, o);
  const after = Array.isArray(sent.items) ? sent : await callTool('get_cart', {}, o);

  const unusable = new Set([...list(after.unserviceableItems), ...list(sent.removedOutOfStockItems)].map(skuOf));
  const inCart = new Set(list(after.items).filter((i) => i.isInStockAndAvailable !== false && Number(i.quantity) > 0).map(skuOf).filter((s) => !unusable.has(s)));
  const fewer = new Set(list(sent.reducedQuantityItems).map((i) => str(i.spinId)));
  const has = (l: CartLine) => inCart.has(l.sku_id);
  const bill = after.billBreakdown as { toPay?: { value?: unknown } } | undefined;
  return {
    added: lines.filter(has).map((l) => l.id),
    out_of_stock: lines.filter((l) => !has(l)).map((l) => l.id),
    reduced: lines.filter((l) => has(l) && fewer.has(l.spin_id)).map((l) => l.id),
    kept: others.filter((i) => inCart.has(skuOf(i))).length,
    to_pay: str(bill?.toPay?.value) || null,
  };
}

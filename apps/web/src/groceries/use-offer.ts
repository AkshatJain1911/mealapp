'use client';

import { useEffect, useMemo, useState } from 'react';
import { NO_PICKS, type QuoteState } from './compare';
import { bestOffer } from './needs';
import { createProviders, groceryConfig } from './store/config';
import type { StoreId, StoreProvider } from './store/types';
import type { GroceryItem } from './types';

export interface Offer {
  store: StoreId;
  name: string;
  /** Goods, fees and total for the ticked items, paise. Fees are included in `total`. */
  goods: number;
  fees: number;
  total: number;
  free: boolean;
  handling: number;
  delivery: number;
  /** Items this app doesn't have. */
  missing: GroceryItem[];
  /** This app's price for each item's suggested amount, paise. */
  prices: Readonly<Record<string, number>>;
}

/**
 * The cheapest app for these items, fees included: every app is asked in parallel (the same quotes
 * /groceries asks for), and the answer waits for all of them so it doesn't change under the user.
 * `ticked` is the subset to price (the sheet's ticks); quotes are for all of `items`.
 */
export function useOffer(items: readonly GroceryItem[], ticked: readonly GroceryItem[], enabled: boolean): Offer | null {
  const sig = items.map((i) => `${i.id}:${i.packs}`).join(',');
  const providers: StoreProvider[] = useMemo(() => createProviders(groceryConfig(''), items.map((i) => i.id)), [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  const order = useMemo(() => providers.map((p) => p.id), [providers]);
  const [quotes, setQuotes] = useState<{ sig: string; byStore: Map<StoreId, QuoteState> }>({ sig: '', byStore: new Map() });

  useEffect(() => {
    if (!enabled || !items.length) return;
    const ac = new AbortController();
    const q = items.map((i) => ({ id: i.id, name: i.name, unit: i.unit, pack_size: i.pack_size, packs: i.packs, seed_pack_paise: i.seed_pack_paise }));
    providers.forEach((p) => {
      const put = (state: QuoteState) => setQuotes((cur) => {
        const byStore = new Map(cur.sig === sig ? cur.byStore : []);
        byStore.set(p.id, state);
        return { sig, byStore };
      });
      p.getQuote(q, { signal: ac.signal })
        .then((quote) => put({ status: 'ok', quote }))
        .catch(() => { if (!ac.signal.aborted) put({ status: 'error' }); });
    });
    return () => ac.abort();
  }, [enabled, providers, sig]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!enabled || quotes.sig !== sig || quotes.byStore.size < providers.length) return null;
  const pricedOn = ticked.length ? ticked : items;
  const best = bestOffer(quotes.byStore, pricedOn, NO_PICKS, order);
  if (!best) return null;
  const q = quotes.byStore.get(best.store);
  if (q?.status !== 'ok') return null;
  const p = providers.find((x) => x.id === best.store)!;
  return {
    store: best.store, name: p.name,
    goods: best.sum.goods, fees: best.sum.fees, total: best.sum.total, free: best.sum.free,
    handling: q.quote.fees.handling_paise, delivery: best.sum.free ? 0 : q.quote.fees.delivery_paise,
    missing: best.sum.missing,
    prices: q.quote.prices,
  };
}

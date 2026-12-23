'use client';

import { useEffect, useMemo, useState } from 'react';
import { cheapest, sumsFor, type Picks, type QuoteState } from '@/groceries/compare';
import { createProviders, groceryConfig } from '@/groceries/store/config';
import type { StoreId } from '@/groceries/store/types';
import type { GroceryItem, GroceryList } from '@/groceries/types';

/** "₹3,357 on Instamart, the cheapest today": the same quotes /groceries asks for, only when needed. */
export function useCheapest(list: GroceryList, cart: readonly GroceryItem[], picks: Picks, enabled: boolean): { store: string; total_paise: number } | null {
  const ids = [...list.items, ...list.basics].map((i) => `${i.id}:${i.packs}`).join(',');
  const providers = useMemo(() => createProviders(groceryConfig(''), [...list.items, ...list.basics].map((i) => i.id)), [ids]); // eslint-disable-line react-hooks/exhaustive-deps
  const [quotes, setQuotes] = useState<{ key: string; byStore: Map<StoreId, QuoteState> }>({ key: '', byStore: new Map() });

  useEffect(() => {
    if (!enabled) return;
    const ac = new AbortController();
    const items = [...list.items, ...list.basics].map((i) => ({ id: i.id, name: i.name, unit: i.unit, pack_size: i.pack_size, packs: i.packs, seed_pack_paise: i.seed_pack_paise }));
    providers.forEach((p) => {
      const put = (state: QuoteState) => setQuotes((q) => {
        const byStore = new Map(q.key === ids ? q.byStore : []);
        byStore.set(p.id, state);
        return { key: ids, byStore };
      });
      p.getQuote(items, { signal: ac.signal })
        .then((quote) => put({ status: 'ok', quote }))
        // This app couldn't be checked; the others still count.
        .catch(() => { if (!ac.signal.aborted) put({ status: 'error' }); });
    });
    return () => ac.abort();
  }, [enabled, providers, ids]); // eslint-disable-line react-hooks/exhaustive-deps

  // Wait for every app, so the cheapest doesn't change under the user's eyes.
  if (!enabled || quotes.key !== ids || quotes.byStore.size < providers.length) return null;
  const sums = sumsFor(quotes.byStore, cart, picks);
  const best = cheapest(sums, providers.map((p) => p.id));
  if (!best) return null;
  return { store: providers.find((p) => p.id === best)!.name, total_paise: sums.get(best)!.total };
}

/**
 * The grocery screen's state, in one reducer: ticks and quantities, the chosen app, the open row,
 * sheets, quotes as they arrive, the cart as it fills, and the toast.
 */
import { cheapest, inCart, sumsFor, type Picks, type QuoteState } from './compare';
import type { FillEvent, FillResult, StoreId } from './store/types';
import type { GroceryList } from './types';

export type Sheet = { type: 'share'; which: 'veg' | 'all' } | { type: 'items'; ids: readonly string[] } | { type: 'address' } | { type: 'cart' };

export interface CartRun {
  run: number;
  store: StoreId;
  /** What was sent to the app, in order. */
  items: readonly string[];
  /** Processed so far (added or ran out). */
  done: number;
  added: readonly string[];
  ranOut: readonly string[];
  phase: 'filling' | 'ready' | 'failed';
  /** What the app answered, once ready. */
  result: FillResult | null;
  /** Why it failed: the cart holds things for another address. */
  otherAddress?: boolean;
  /** Our own cart, not the app's: the app won't take the list, so it is copied and the app opened. */
  ours?: true;
}

export interface GroceryState {
  picks: Picks;
  /** The app chosen. Null until prices first arrive; then the cheapest, and only the user changes it. */
  store: StoreId | null;
  /** The first full set of quotes has been handled (the one moment the screen may choose an app). */
  firstLoadDone: boolean;
  open: string | null;
  sheet: Sheet | null;
  /** Quotes for the list with this signature. Another signature means they are being fetched again. */
  quotes: { sig: string; byStore: Partial<Record<StoreId, QuoteState>> };
  cart: CartRun | null;
  runSeq: number;
  toast: { id: number; text: string } | null;
  toastSeq: number;
}

export type Action =
  | { type: 'toggle'; id: string; have?: boolean }
  | { type: 'more'; id: string }
  /** `by`: how many packs a tap is (stepOf). With nothing less to buy, 0, it is struck out: the household has it. */
  | { type: 'less'; id: string; by: number; have?: boolean }
  | { type: 'plus'; id: string; by: number; have?: boolean }
  | { type: 'basic'; id: string }
  | { type: 'toLocal' }
  | { type: 'unlocal' }
  | { type: 'pick'; store: StoreId }
  | { type: 'share'; which: 'veg' | 'all' }
  /** Tapping the cart. `ids`: what is in it now. */
  | { type: 'items'; ids: readonly string[] }
  | { type: 'closeSheet' }
  | { type: 'order'; store: StoreId; items: readonly string[]; ours?: true }
  | { type: 'fillItem'; run: number; event: FillEvent }
  | { type: 'fillDone'; run: number; result: FillResult }
  | { type: 'fillFailed'; run: number; otherAddress?: boolean }
  | { type: 'address' }
  | { type: 'quoteStart'; sig: string; store: StoreId }
  | { type: 'quote'; sig: string; store: StoreId; state: QuoteState; list: GroceryList; order: readonly StoreId[] }
  | { type: 'toast'; text: string }
  | { type: 'dismissToast'; id: number };

export function initialState(saved: { picks: Picks; store: StoreId | null }): GroceryState {
  return { picks: saved.picks, store: saved.store, firstLoadDone: false, open: null, sheet: null, quotes: { sig: '', byStore: {} }, cart: null, runSeq: 0, toast: null, toastSeq: 0 };
}

const without = <T>(o: Readonly<Record<string, T>>, k: string): Record<string, T> => {
  const c = { ...o };
  delete c[k];
  return c;
};

function picksWith(s: GroceryState, p: Partial<Picks>): GroceryState {
  return { ...s, picks: { ...s.picks, ...p } };
}

/** Packs more or fewer than now. Back at the suggested amount, nothing is kept. */
function step(p: Picks, id: string, by: number): Record<string, number> {
  const n = (p.extra?.[id] ?? 0) + by;
  return n === 0 ? without(p.extra ?? {}, id) : { ...p.extra, [id]: n };
}

export function reducer(s: GroceryState, a: Action): GroceryState {
  const p = s.picks;
  switch (a.type) {
    case 'toggle':
      // A bought item ("Already have it") is ticked again to buy more; others are unticked when had.
      if (a.have) return picksWith(s, { again: p.again?.[a.id] ? without(p.again, a.id) : { ...(p.again ?? {}), [a.id]: true } });
      return picksWith(s, { off: p.off[a.id] ? without(p.off, a.id) : { ...p.off, [a.id]: true } });
    case 'more':
      return { ...s, open: s.open === a.id ? null : a.id };
    case 'less': {
      if (a.by > 0) return picksWith(s, { extra: step(p, a.id, -a.by) });
      if (a.have) return { ...picksWith(s, { again: without(p.again ?? {}, a.id) }), open: null };
      return { ...picksWith(s, { off: { ...p.off, [a.id]: true } }), open: null };
    }
    case 'plus':
      if (a.have) return picksWith(s, { extra: step(p, a.id, a.by), again: { ...(p.again ?? {}), [a.id]: true } });
      return picksWith(s, { extra: step(p, a.id, a.by), off: without(p.off, a.id) });
    case 'basic':
      return picksWith(s, { basics: p.basics[a.id] ? without(p.basics, a.id) : { ...p.basics, [a.id]: true } });
    case 'toLocal':
      return { ...picksWith(s, { local: true }), open: null };
    case 'unlocal':
      // Ticks and quantities were never touched, so putting veg back restores them as they were.
      return picksWith(s, { local: false });
    case 'pick':
      return { ...s, store: a.store, firstLoadDone: true };
    case 'share':
      return { ...s, sheet: { type: 'share', which: a.which }, open: null };
    case 'items':
      return { ...s, sheet: { type: 'items', ids: a.ids }, open: null };
    case 'address':
      return { ...s, sheet: { type: 'address' }, open: null, toast: null };
    case 'closeSheet':
      // Closing the cart sheet while it fills cancels the filling (the screen aborts the run).
      return { ...s, sheet: null, cart: null };
    case 'order': {
      const run = s.runSeq + 1;
      if (a.ours) return { ...s, sheet: { type: 'cart' }, open: null, runSeq: run, cart: { run, store: a.store, items: a.items, done: a.items.length, added: a.items, ranOut: [], phase: 'ready', result: null, ours: true } };
      return { ...s, sheet: { type: 'cart' }, open: null, runSeq: run, cart: { run, store: a.store, items: a.items, done: 0, added: [], ranOut: [], phase: 'filling', result: null } };
    }
    case 'fillItem': {
      const c = s.cart;
      if (!c || c.run !== a.run) return s;
      const cart = {
        ...c,
        done: c.done + 1,
        added: a.event.status === 'added' ? [...c.added, a.event.id] : c.added,
        ranOut: a.event.status === 'out_of_stock' ? [...c.ranOut, a.event.id] : c.ranOut,
      };
      // Something that ran out is now missing at that app, so the comparison updates too.
      const q = s.quotes.byStore[c.store];
      if (a.event.status === 'out_of_stock' && q?.status === 'ok') {
        const quote = { ...q.quote, unavailable: [...q.quote.unavailable, a.event.id] };
        return { ...s, cart, quotes: { ...s.quotes, byStore: { ...s.quotes.byStore, [c.store]: { status: 'ok', quote } } } };
      }
      return { ...s, cart };
    }
    case 'fillDone':
      if (!s.cart || s.cart.run !== a.run || a.result.cancelled) return s;
      return { ...s, cart: { ...s.cart, phase: 'ready', done: s.cart.items.length, result: a.result } };
    case 'fillFailed':
      if (!s.cart || s.cart.run !== a.run) return s;
      return { ...s, cart: { ...s.cart, phase: 'failed', ...(a.otherAddress ? { otherAddress: true } : {}) } };
    case 'quoteStart': {
      const byStore = s.quotes.sig === a.sig ? s.quotes.byStore : {};
      return { ...s, quotes: { sig: a.sig, byStore: { ...byStore, [a.store]: { status: 'loading' } } } };
    }
    case 'quote': {
      const byStore = { ...(s.quotes.sig === a.sig ? s.quotes.byStore : {}), [a.store]: a.state };
      const next = { ...s, quotes: { sig: a.sig, byStore } };
      // First load: once every app has answered, select the cheapest (keeping a saved choice that
      // could be checked). After that, the app changes only when the user taps one.
      const settled = a.order.every((id) => byStore[id] && byStore[id]!.status !== 'loading');
      if (!settled || s.firstLoadDone) return next;
      const map = new Map(a.order.map((id) => [id, byStore[id] ?? { status: 'loading' as const }]));
      const best = cheapest(sumsFor(map, inCart(a.list, s.picks), s.picks), a.order);
      if (!best) return next; // nothing could be checked: decide on the next try
      const keepSaved = s.store !== null && byStore[s.store]?.status === 'ok';
      return { ...next, firstLoadDone: true, store: keepSaved ? s.store : best };
    }
    case 'toast': {
      const id = s.toastSeq + 1;
      return { ...s, toast: { id, text: a.text }, toastSeq: id };
    }
    case 'dismissToast':
      return s.toast?.id === a.id ? { ...s, toast: null } : s;
  }
}

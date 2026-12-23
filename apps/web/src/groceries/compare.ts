/**
 * Prices across apps: totals, the cheapest, and every line of copy that depends on them. Pure.
 * Copy is the design's (groceries-reference.html) via gt(), plus the states it doesn't draw
 * (loading, an app failing, one app only).
 *
 * Rules:
 *  - An app's total is ticked items × quantity at its prices, plus its fees.
 *  - Cheapest = fewest missing items first, then lowest total. Missing items never win on price.
 *  - The budget is a week's, so it is compared with what this week uses: fresh things in full, monthly
 *    staples by share (CLAUDE.md decision 5). The plan's total is worked out the same way.
 *  - The savings line compares only apps missing the same number of items.
 */
import { gt, items as plural } from '@/i18n/groceries';
import { formatPaise } from '@/i18n';
import type { FillResult, StoreAddress, StoreId, StoreQuote } from './store/types';
import { joinAnd, low } from './text';
import type { GroceryItem, GroceryList } from './types';

export interface Picks {
  /** Unticked: the household already has it. */
  off: Readonly<Record<string, true>>;
  /** Multiples of the suggested amount; 1 when absent. */
  qty: Readonly<Record<string, number>>;
  /** Basics the user added (all start unticked). */
  basics: Readonly<Record<string, true>>;
  /** Veg and fruit go to the sabziwala instead. */
  local: boolean;
  /** Ticked again after being bought ("Already have it" items the user wants more of). */
  again?: Readonly<Record<string, true>>;
}

export const NO_PICKS: Picks = { off: {}, qty: {}, basics: {}, local: false };

export type QuoteState =
  | { status: 'loading' }
  | { status: 'error' }
  /** Not signed in to the app yet. */
  | { status: 'connect' }
  /** Signed in, with several saved addresses and none picked. */
  | { status: 'address'; addresses: readonly StoreAddress[] }
  | { status: 'ok'; quote: StoreQuote };

export interface StoreRef {
  id: StoreId;
  name: string;
}

export const qtyOf = (p: Picks, id: string): number => p.qty[id] ?? 1;
export const isOn = (p: Picks, item: GroceryItem): boolean =>
  item.have ? p.again?.[item.id] === true : item.section === 'basic' ? p.basics[item.id] === true : p.off[item.id] !== true;

/** What goes in the cart: ticked items (veg and fruit not, when they go to the sabziwala), and ticked basics. */
export function inCart(list: GroceryList, p: Picks): GroceryItem[] {
  return list.items.filter((i) => isOn(p, i) && !(p.local && i.section === 'veg')).concat(list.basics.filter((b) => isOn(p, b)));
}

/** Every item on the list is bought this week, and nothing is ticked again or added from the basics. */
export function allBought(list: GroceryList, p: Picks): boolean {
  return list.items.length > 0 && list.items.every((i) => i.have) && inCart(list, p).length === 0;
}

export interface StoreSum {
  goods: number;
  fees: number;
  total: number;
  /** The part of the total this week uses, fees included. */
  week: number;
  missing: GroceryItem[];
  free: boolean;
  /** Items this app has. */
  count: number;
}

export function storeSum(q: StoreQuote, cart: readonly GroceryItem[], p: Picks): StoreSum {
  let goods = 0;
  let used = 0;
  const missing: GroceryItem[] = [];
  for (const i of cart) {
    const price = q.prices[i.id];
    if (price === undefined || q.unavailable.includes(i.id)) missing.push(i);
    else {
      goods += price * qtyOf(p, i.id);
      // A second bag of atta is for later: this week still uses the same amount.
      used += i.week_share < 1 ? Math.round(price * i.week_share) : price * qtyOf(p, i.id);
    }
  }
  const free = goods >= q.fees.free_delivery_from_paise;
  const fees = goods ? q.fees.handling_paise + (free ? 0 : q.fees.delivery_paise) : 0;
  return { goods, fees, total: goods + fees, week: used + fees, missing, free, count: cart.length - missing.length };
}

/** Fewest missing items, then lowest total; ties go to the first app in the setting's order. */
export function cheapest(sums: ReadonlyMap<StoreId, StoreSum>, order: readonly StoreId[]): StoreId | null {
  const ok = order.filter((id) => sums.has(id));
  if (!ok.length) return null;
  return [...ok].sort((x, y) => sums.get(x)!.missing.length - sums.get(y)!.missing.length || sums.get(x)!.total - sums.get(y)!.total)[0]!;
}

export function sumsFor(quotes: ReadonlyMap<StoreId, QuoteState>, cart: readonly GroceryItem[], p: Picks): Map<StoreId, StoreSum> {
  const out = new Map<StoreId, StoreSum>();
  for (const [id, q] of quotes) if (q.status === 'ok') out.set(id, storeSum(q.quote, cart, p));
  return out;
}

const names = (list: readonly GroceryItem[]) => list.map((x) => low(x.name)).join(', ');

// ─── Screen model ─────────────────────────────────────────────────────────────────────────────

export interface CardModel {
  id: StoreId;
  name: string;
  on: boolean;
  /** 'soon': not to be had yet, so its card is empty. */
  status: QuoteState['status'] | 'soon';
  tag: string;
  /** What the list costs there. Empty unless the price is live. */
  price: string;
  cheap: boolean;
}

/**
 * Amounts are shown only when they are an app's live prices (founder decision, Dec 2026): never a sample
 * or an estimate, and nothing about money saved.
 */
export interface ScreenModel {
  head: string;
  sub: string;
  cards: CardModel[];
  /** The app the list is ordered on. */
  sel: StoreId;
  eta: string;
  /** What the big button does. */
  does: 'order' | 'retry' | 'connect' | 'address';
  /** Live prices are in: the list's total there, before the app's own charges. */
  total: string;
  /** "A little over your weekly budget", or empty when the week is within it. */
  over: string;
  canOrder: boolean;
  orderText: string;
  best: StoreId | null;
  me: StoreSum | null;
  /** What the best app costs less than the dearest one with the same list, paise. Not shown; counted once the order is confirmed. */
  saving_paise: number;
  /** The app that saving is compared with. */
  saving_vs: StoreId | null;
}

/** Over by up to a tenth reads as "a little". Empty within the budget. */
export function overText(total_paise: number, budget_paise: number): string {
  if (total_paise <= budget_paise) return '';
  return gt(total_paise > budget_paise * 1.1 ? 'over' : 'over.little');
}

export function screenModel(args: {
  list: GroceryList;
  picks: Picks;
  stores: readonly StoreRef[];
  /** Apps to show empty. */
  soon?: readonly StoreRef[];
  quotes: ReadonlyMap<StoreId, QuoteState>;
  selected: StoreId | null;
  budget_paise: number;
  people: number;
  /** After the main order: only what's still needed is listed. */
  rest?: boolean;
  /** Prices have been in once; until then the heading waits for every app. */
  firstLoadDone: boolean;
}): ScreenModel {
  const { list, picks, stores, quotes, budget_paise } = args;
  const order = stores.map((s) => s.id);
  const cart = inCart(list, picks);
  const sums = sumsFor(quotes, cart, picks);
  const best = cheapest(sums, order);
  const status = (id: StoreId) => quotes.get(id)?.status ?? 'loading';
  const settled = order.every((id) => status(id) !== 'loading');
  const selected = args.selected && order.includes(args.selected) ? args.selected : null;
  const sel = selected ?? (settled ? best : null) ?? order[0]!;
  const nameOf = (id: StoreId) => stores.find((s) => s.id === id)!.name;
  const shop = nameOf(sel);
  const me = sums.get(sel) ?? null;
  const empty = cart.length === 0 || (me !== null && me.total === 0 && me.missing.length === 0);
  const st = status(sel);
  const allFailed = settled && order.every((id) => status(id) === 'error');
  const needs = st === 'connect' || st === 'address' ? st : null;
  const q = quotes.get(sel);
  const live = q?.status === 'ok' && q.quote.lines !== undefined;
  const solo = stores.length === 1;
  const etaOf = (id: StoreId) => {
    const q = quotes.get(id);
    return q?.status === 'ok' ? q.quote.delivery_mins : null;
  };

  let head: string;
  let sub: string;
  const failed = order.filter((id) => status(id) === 'error').map(nameOf);
  if (allFailed) {
    head = gt('head.failed_all');
    sub = gt('sub.failed_all');
  } else if (needs) {
    head = gt('head.ready');
    sub = gt(needs === 'connect' ? 'sub.connect' : 'sub.address', { store: shop });
  } else if (sums.size === 0 || (!settled && !args.firstLoadDone)) {
    head = gt('head.checking');
    sub = solo ? gt('sub.checking_solo', { store: shop }) : gt('sub.checking', { stores: joinAnd(stores.map((s) => s.name)) });
  } else if (empty) {
    head = gt('head.empty');
    sub = gt('sub.empty');
  } else if (!me) {
    head = gt(status(sel) === 'error' ? 'head.failed_one' : 'head.checking_one', { store: shop });
    sub = gt(status(sel) === 'error' ? 'sub.failed_one' : 'sub.checking_one');
  } else {
    head = gt('head.ready');
    sub = me.missing.length ? gt('sub.lacks', { store: shop, items: names(me.missing) })
      : failed.length ? gt('sub.only_failed', { stores: joinAnd(failed) })
        : args.rest ? gt('sub.rest') : gt(args.people === 1 ? 'sub.week.one' : 'sub.week.other', { n: args.people });
  }

  // The best app against the dearest one with the same list: kept with the order, never shown.
  let saving_paise = 0;
  let saving_vs: StoreId | null = null;
  if (me && !empty && sel === best) {
    const far = order.filter((n) => n !== sel && sums.get(n)?.missing.length === me.missing.length)
      .sort((x, y) => sums.get(y)!.total - sums.get(x)!.total)[0];
    if (far !== undefined && sums.get(far)!.total > me.total) {
      saving_paise = sums.get(far)!.total - me.total;
      saving_vs = far;
    }
  }

  const bestSum = best ? sums.get(best)! : null;
  const cards: CardModel[] = stores.map((t) => {
    const on = t.id === sel;
    const st = status(t.id);
    const x = sums.get(t.id);
    const mins = etaOf(t.id);
    const cheap = !solo && sums.size > 1 && t.id === best && !empty && settled;
    let tag: string;
    if (st === 'loading') tag = gt('tag.checking');
    else if (st === 'error') tag = gt('tag.failed');
    else if (st === 'connect') tag = gt('tag.connect');
    else if (st === 'address') tag = gt('tag.address');
    else if (empty || solo || !bestSum || !x || sums.size < 2) tag = mins === null ? gt(x?.missing.length ? 'tag.missing' : 'tag.all', { n: x?.missing.length ?? 0 }) : gt('tag.mins', { mins });
    else if (cheap) tag = gt('tag.best');
    else tag = x.missing.length ? gt('tag.missing', { n: x.missing.length }) : gt('tag.all');
    const own = quotes.get(t.id);
    const price = x?.goods && !empty && own?.status === 'ok' && own.quote.lines ? formatPaise(x.goods) : '';
    return { id: t.id, name: t.name, on, status: st, tag, cheap, price };
  });
  for (const t of args.soon ?? []) cards.push({ id: t.id, name: t.name, on: false, status: 'soon', tag: gt('tag.soon'), cheap: false, price: '' });
  const eta = etaOf(sel);

  return {
    head, sub, cards, sel,
    eta: eta === null ? shop : gt('eta', { store: shop, mins: eta }),
    does: allFailed ? 'retry' : needs ?? 'order',
    total: live && me?.goods && !empty ? formatPaise(me.goods) : '',
    over: me && !empty ? overText(me.week, budget_paise) : '',
    canOrder: allFailed || needs !== null || (!empty && me !== null && me.count > 0),
    orderText: allFailed ? gt('retry') : needs ? gt(needs === 'connect' ? 'connect' : 'address.pick', { store: shop }) : gt('order', { store: shop }),
    best, me, saving_paise, saving_vs,
  };
}

// ─── Rows ─────────────────────────────────────────────────────────────────────────────────────

export interface RowModel {
  item: GroceryItem;
  on: boolean;
  qty: number;
  meta: string;
  missing: boolean;
  /** Live price for what would go in the cart. Empty when there is none. */
  price: string;
}

/** One row: ticked or not, and whether the selected app sells it. */
export function rowModel(item: GroceryItem, p: Picks, stores: readonly StoreRef[], quotes: ReadonlyMap<StoreId, QuoteState>, selected: StoreId): RowModel {
  const on = isOn(p, item);
  const q = qtyOf(p, item.id);
  const shop = stores.find((s) => s.id === selected)?.name ?? '';
  const s = quotes.get(selected);
  // Not known yet, or couldn't check: nothing is said.
  const gone = s?.status === 'ok' && (s.quote.unavailable.includes(item.id) || s.quote.prices[item.id] === undefined);
  const line = s?.status === 'ok' && !gone ? s.quote.lines?.[item.id] : undefined;
  // With live prices the row names the product itself: that is what will be in the cart.
  const what = line
    ? gt('row.product', { product: line.name, pack: line.count * q > 1 ? gt('row.times', { n: line.count * q, pack: line.pack }) : line.pack })
    : q > 1 ? gt('row.times', { n: q, pack: item.pack_label }) : item.pack_label;
  return {
    item, on, qty: q,
    meta: !on ? gt('row.have') : gone ? gt('row.not_on', { store: shop }) : what,
    missing: gone,
    price: on && line && s?.status === 'ok' ? formatPaise(s.quote.prices[item.id]! * q) : '',
  };
}

// ─── Cart sheet ───────────────────────────────────────────────────────────────────────────────

/** What the selected app can take: the cart, less what it doesn't sell. */
export function fillable(list: GroceryList, p: Picks, q: StoreQuote): GroceryItem[] {
  return inCart(list, p).filter((i) => q.prices[i.id] !== undefined && !q.unavailable.includes(i.id));
}

/** The "ready" summary from what actually went in: how much was added, the time, and anything left out. The app itself shows the bill. */
export function readyRows(args: {
  added: readonly GroceryItem[];
  ranOut: readonly GroceryItem[];
  notSold: readonly GroceryItem[];
  quote: StoreQuote;
  shop: string;
  /** What the app itself answered, when it is live. */
  result?: Pick<FillResult, 'reduced' | 'kept' | 'to_pay'> | null;
}): { a: string; b: string }[] {
  const { added, ranOut, notSold, quote, shop, result } = args;
  const rows = [{ a: gt('cart.added'), b: plural(added.length) }];
  if (result?.kept) rows.push({ a: gt('cart.kept'), b: plural(result.kept) });
  if (result?.to_pay) rows.push({ a: gt('cart.to_pay'), b: result.to_pay });
  if (quote.delivery_mins !== null) rows.push({ a: gt('cart.arrives'), b: gt('cart.mins', { mins: quote.delivery_mins }) });
  const fewer = added.filter((i) => result?.reduced?.includes(i.id));
  if (fewer.length) rows.push({ a: gt('cart.fewer'), b: fewer.map((x) => x.name).join(', ') });
  if (notSold.length) rows.push({ a: gt('cart.not_on', { store: shop }), b: notSold.map((x) => x.name).join(', ') });
  if (ranOut.length) rows.push({ a: gt('cart.ran_out'), b: ranOut.map((x) => x.name).join(', ') });
  return rows;
}

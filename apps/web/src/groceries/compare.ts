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
import { amount, packLabels } from './catalog';
import type { FillResult, StoreAddress, StoreId, StoreLine, StoreQuote } from './store/types';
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
  /** Packs more (or fewer, below 0) than suggested, from the stepper. */
  extra?: Readonly<Record<string, number>>;
  /** Ticked again after being bought ("Already have it" items the user wants more of). */
  again?: Readonly<Record<string, true>>;
}

export const NO_PICKS: Picks = { off: {}, qty: {}, basics: {}, local: false };

export type QuoteState =
  | { status: 'loading' }
  /** `refused`: the app itself is turned away, whoever is signed in. The list is copied and the app opened instead. */
  | { status: 'error'; refused?: boolean }
  /** Not signed in to the app yet. */
  | { status: 'connect' }
  /** Signed in, with several saved addresses and none picked. */
  | { status: 'address'; addresses: readonly StoreAddress[] }
  | { status: 'ok'; quote: StoreQuote };

export interface StoreRef {
  id: StoreId;
  name: string;
}

/** How many packs to buy. `qty` multiplies the suggestion: weeks saved before the stepper went pack by pack have it. */
export const packsOf = (p: Picks, i: GroceryItem): number => Math.max(1, i.packs * (p.qty[i.id] ?? 1) + (p.extra?.[i.id] ?? 0));

/** An amount of packs in words, English and Hindi: "3 kg", "2 packs of 500 g". */
export function packText(i: GroceryItem, packs: number): { en: string; hi: string; /** For the stepper: "1.2 kg", not "3 tubs of 400 g". */ short: string } {
  const t = packWords(i, packs);
  return { ...t, short: i.style === 'pack' || i.style === 'tub' ? amount(packs * i.pack_size, i.unit) : t.en };
}

function packWords(i: GroceryItem, packs: number): { en: string; hi: string } {
  if (packs === i.packs) return { en: i.pack_label, hi: i.pack_label_hi };
  if (i.style) return packLabels(i.style, packs, i.pack_size, i.unit);
  const n = packs / i.packs;
  return { en: gt('row.times', { n, pack: i.pack_label }), hi: `${n} x ${i.pack_label_hi}` };
}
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

/** A live app has its own pack sizes: how many of its packs cover this many of ours. */
export const liveCount = (line: StoreLine, i: GroceryItem, packs: number): number => Math.max(1, Math.ceil((line.count * packs) / i.packs - 1e-9));

/**
 * How many of our packs one tap on the stepper is. With a live app, as many as it takes for the cart to change by
 * at least one of its packs, so no tap does nothing. 0: there is nothing less than this.
 */
export function stepOf(i: GroceryItem, packs: number, by: 1 | -1, line?: StoreLine): number {
  if (!line) return by === -1 && packs <= 1 ? 0 : 1;
  const now = liveCount(line, i, packs);
  for (let n = 1; n < 100 && packs + by * n >= 1; n++) if (liveCount(line, i, packs + by * n) !== now) return n;
  return 0;
}

/** An app prices the suggested amount; this is the price of what the stepper says, paise. */
function costOf(q: StoreQuote, i: GroceryItem, p: Picks): number {
  const price = q.prices[i.id]!;
  const line = q.lines?.[i.id];
  return Math.round(line ? (price * liveCount(line, i, packsOf(p, i))) / line.count : (price * packsOf(p, i)) / i.packs);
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
      const cost = costOf(q, i, p);
      goods += cost;
      // A second bag of atta is for later: this week still uses the same amount.
      used += i.week_share < 1 ? Math.min(cost, Math.round(price * i.week_share)) : cost;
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
  status: QuoteState['status'];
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
  /** "At your door in 12 min". Empty when the app doesn't say. */
  eta: string;
  /** What the big button does. */
  does: 'order' | 'open' | 'retry' | 'connect' | 'address';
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
  const refused = q?.status === 'error' && q.refused === true;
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
    sub = refused ? gt('sub.refused', { store: shop }) : gt('sub.failed_all');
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
  const eta = etaOf(sel);

  return {
    head, sub, cards, sel,
    eta: eta === null ? '' : gt('eta', { mins: eta }),
    does: allFailed ? (refused ? 'open' : 'retry') : needs ?? 'order',
    total: live && me?.goods && !empty ? formatPaise(me.goods) : '',
    over: me && !empty ? overText(me.week, budget_paise) : '',
    canOrder: (refused ? cart.length > 0 : allFailed) || needs !== null || (!empty && me !== null && me.count > 0),
    orderText: allFailed && !refused ? gt('retry') : needs ? gt(needs === 'connect' ? 'connect' : 'address.pick', { store: shop }) : gt('order', { store: shop }),
    best, me, saving_paise, saving_vs,
  };
}

// ─── Rows ─────────────────────────────────────────────────────────────────────────────────────

export interface RowModel {
  item: GroceryItem;
  on: boolean;
  /** Packs to buy, ours. */
  packs: number;
  /** What goes in the cart: "1.5 kg", or with a live app its own packs, "2 x 500 g". */
  pack: string;
  /** The same, short enough for the stepper. */
  short: string;
  /** The live product's own name. Empty when prices aren't live. */
  product: string;
  /** Under the name: the product, or why it isn't going in the cart. */
  meta: string;
  missing: boolean;
  /** Live price for what would go in the cart. Empty when there is none. */
  price: string;
  /** Its price is being looked up. */
  wait: boolean;
}

/** One row: ticked or not, whether the selected app sells it, and with live prices the product itself. */
export function rowModel(item: GroceryItem, p: Picks, stores: readonly StoreRef[], quotes: ReadonlyMap<StoreId, QuoteState>, selected: StoreId): RowModel {
  const on = isOn(p, item);
  const packs = packsOf(p, item);
  const shop = stores.find((s) => s.id === selected)?.name ?? '';
  const s = quotes.get(selected);
  const quote = s?.status === 'ok' ? s.quote : null;
  // Not known yet, or couldn't check: nothing is said.
  const gone = quote !== null && (quote.unavailable.includes(item.id) || quote.prices[item.id] === undefined);
  const line = gone ? undefined : quote?.lines?.[item.id];
  const n = line ? liveCount(line, item, packs) : 0;
  const theirs = line ? (n > 1 ? gt('row.times', { n, pack: line.pack }) : line.pack) : '';
  const ours = packText(item, packs);
  const product = line?.name ?? '';
  return {
    item, on, packs, product,
    pack: theirs || ours.en,
    short: theirs || ours.short,
    meta: !on ? gt('row.have') : gone ? gt('row.not_on', { store: shop }) : product || ours.en,
    missing: gone,
    price: on && line ? formatPaise(costOf(quote!, item, p)) : '',
    wait: on && (s === undefined || s.status === 'loading'),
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

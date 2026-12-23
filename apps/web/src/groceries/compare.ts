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
import { formatPaise } from '@/i18n';
import { gt, items as plural } from '@/i18n/groceries';
import { amount, packLabels } from './catalog';
import type { StoreId, StoreQuote } from './store/types';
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

export type QuoteState = { status: 'loading' } | { status: 'error' } | { status: 'ok'; quote: StoreQuote };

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

/** An app prices the suggested amount; this is the price of what the stepper says, paise. */
const costOf = (price: number, i: GroceryItem, p: Picks): number => Math.round((price * packsOf(p, i)) / i.packs);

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
      const cost = costOf(price, i, p);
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
const rs = formatPaise;

// ─── Screen model ─────────────────────────────────────────────────────────────────────────────

export interface CardModel {
  id: StoreId;
  name: string;
  on: boolean;
  status: QuoteState['status'];
  /** Paise, for the count-up; null shows a dash. */
  total: number | null;
  tag: string;
  cheap: boolean;
  pad: string;
}

export interface ScreenModel {
  head: string;
  sub: string;
  cards: CardModel[];
  /** The app the screen shows prices for. */
  sel: StoreId;
  eta: string;
  empty: boolean;
  /** Nothing could be priced at all: the order button retries. */
  allFailed: boolean;
  /** The selected app's total, paise (0 when empty or unpriced). */
  total: number;
  /** "Save ₹20 on Zepto", when another app with the same list is cheaper. */
  better: { text: string; store: StoreId } | null;
  calm: string;
  /** "₹1,690 is for this week", when some of the total is staples for later. Empty otherwise. */
  share: string;
  canOrder: boolean;
  orderText: string;
  best: StoreId | null;
  me: StoreSum | null;
  /** "You save ₹X compared with …" as the heading says it, paise; 0 when it says no saving. Counted once the order is confirmed. */
  saving_paise: number;
  /** The app that saving is compared with. */
  saving_vs: StoreId | null;
}

export function screenModel(args: {
  list: GroceryList;
  picks: Picks;
  stores: readonly StoreRef[];
  quotes: ReadonlyMap<StoreId, QuoteState>;
  selected: StoreId | null;
  budget_paise: number;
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
  const allFailed = settled && sums.size === 0;
  const solo = stores.length === 1;
  const etaOf = (id: StoreId) => {
    const q = quotes.get(id);
    return q?.status === 'ok' ? q.quote.delivery_mins : null;
  };

  let head: string;
  let sub: string;
  let saving_paise = 0;
  let saving_vs: StoreId | null = null;
  if (allFailed) {
    head = gt('head.failed_all');
    sub = gt('sub.failed_all');
  } else if (sums.size === 0 || (!settled && !args.firstLoadDone)) {
    head = gt('head.checking');
    sub = solo ? gt('sub.checking_solo', { store: shop }) : gt('sub.checking', { stores: joinAnd(stores.map((s) => s.name)) });
  } else if (empty) {
    head = gt('head.empty');
    sub = gt('sub.empty');
  } else if (!me) {
    const failed = status(sel) === 'error';
    head = gt(failed ? 'head.failed_one' : 'head.checking_one', { store: shop });
    sub = gt(failed ? 'sub.failed_one' : 'sub.checking_one');
  } else if (sums.size === 1) {
    const failed = order.filter((id) => status(id) === 'error').map(nameOf);
    head = gt(solo ? 'head.solo' : 'head.only', { store: shop });
    sub = solo || !failed.length ? gt('sub.fees') : gt('sub.only_failed', { stores: joinAnd(failed) });
  } else if (sel === best) {
    const full = order.filter((n) => n !== sel && sums.has(n) && sums.get(n)!.missing.length === me.missing.length)
      .sort((x, y) => sums.get(y)!.total - sums.get(x)!.total);
    const far = full[0];
    head = gt('head.cheapest', { store: shop });
    const only = gt(me.missing.length === 0 ? 'sub.only_full' : 'sub.most');
    sub = far === undefined ? only
      : sums.get(far)!.total === me.total ? gt('sub.tie', { store: nameOf(far) })
        : gt('sub.save', { amount: rs(sums.get(far)!.total - me.total), store: nameOf(far) });
    if (far !== undefined && sums.get(far)!.total > me.total) {
      saving_paise = sums.get(far)!.total - me.total;
      saving_vs = far;
    }
    // An app that looks lower only because it is missing something is named, with what it's missing.
    const bait = order.find((n) => sums.has(n) && sums.get(n)!.missing.length > me.missing.length && sums.get(n)!.total < me.total);
    if (bait !== undefined) {
      sub = far === undefined
        ? gt(me.missing.length === 0 ? 'sub.only_full_bait' : 'sub.most')
        : gt('sub.save_bait', { amount: rs(sums.get(far)!.total - me.total), store: nameOf(far), bait: nameOf(bait), items: names(sums.get(bait)!.missing) });
    }
  } else if (best !== null && me.missing.length > sums.get(best)!.missing.length) {
    head = gt(sums.get(best)!.missing.length ? 'head.has_more' : 'head.has_all', { store: nameOf(best) });
    sub = gt('sub.lacks', { store: shop, items: names(me.missing) });
  } else {
    head = gt('head.cheaper', { store: nameOf(best!), amount: rs(me.total - sums.get(best!)!.total) });
    sub = gt('sub.same_list');
  }

  const bestSum = best ? sums.get(best)! : null;
  const cards: CardModel[] = stores.map((t) => {
    const on = t.id === sel;
    const st = status(t.id);
    const x = sums.get(t.id);
    const cheap = !solo && sums.size > 1 && t.id === best && !empty && settled;
    let tag: string;
    if (st === 'loading') tag = gt('tag.checking');
    else if (st === 'error') tag = gt('tag.failed');
    else if (empty || solo || !bestSum || !x || sums.size < 2) tag = gt('tag.mins', { mins: etaOf(t.id) ?? '' });
    else if (cheap) tag = gt('tag.cheapest');
    else if (x.missing.length > bestSum.missing.length) tag = gt('tag.missing', { n: x.missing.length });
    else if (x.total === bestSum.total) tag = gt('tag.same');
    else tag = gt('tag.more', { amount: rs(x.total - bestSum.total) });
    return {
      id: t.id, name: t.name, on, status: st, total: x ? x.total : null, tag, cheap,
      pad: cheap ? '2px 8px' : '2px 0',
    };
  });

  const total = me?.total ?? 0;
  const left = budget_paise - (me?.week ?? 0);
  const sameList = me !== null && bestSum !== null && me.missing.length === bestSum.missing.length;
  const better = me && bestSum && !empty && best !== null && sel !== best && sameList && settled && bestSum.total < me.total
    ? { text: gt('better', { amount: rs(me.total - bestSum.total), store: nameOf(best) }), store: best } : null;
  const calm = !me ? (status(sel) === 'loading' ? gt('calm.checking') : '')
    : better ? '' : gt(left >= 0 ? 'under' : 'over', { amount: rs(Math.abs(left)) });
  const share = me && calm && me.week < me.total ? gt('share_of_week', { amount: rs(me.week) }) : '';
  const eta = etaOf(sel);

  return {
    head, sub, cards, sel,
    eta: eta === null ? shop : gt('eta', { store: shop, mins: eta }),
    empty, allFailed, total, better, calm, share,
    canOrder: allFailed || (!empty && me !== null && me.count > 0),
    orderText: allFailed ? gt('retry') : gt('order', { store: shop }),
    best, me, saving_paise, saving_vs,
  };
}

// ─── Rows ─────────────────────────────────────────────────────────────────────────────────────

export interface AcrossCell {
  id: StoreId;
  name: string;
  price: string;
  cheapest: boolean;
}

export interface RowModel {
  item: GroceryItem;
  on: boolean;
  /** Packs to buy. */
  packs: number;
  /** The amount those packs come to: "1.5 kg". */
  pack: string;
  /** The same, short enough for the stepper. */
  short: string;
  meta: string;
  price: string;
  missing: boolean;
  across: AcrossCell[];
}

/** One row: ticked or not, its line at the selected app, and its price everywhere for the open view. */
export function rowModel(item: GroceryItem, p: Picks, stores: readonly StoreRef[], quotes: ReadonlyMap<StoreId, QuoteState>, selected: StoreId): RowModel {
  const on = isOn(p, item);
  const packs = packsOf(p, item);
  const { en: pack, short } = packText(item, packs);
  const shop = stores.find((s) => s.id === selected)?.name ?? '';
  const priceAt = (id: StoreId): number | null | undefined => {
    const s = quotes.get(id);
    if (s?.status !== 'ok') return undefined; // not known yet, or couldn't check
    return s.quote.unavailable.includes(item.id) ? null : s.quote.prices[item.id] ?? null;
  };
  const mine = priceAt(selected);
  const gone = mine === null;
  const known = stores.map((s) => priceAt(s.id)).filter((x): x is number | null => x !== undefined);
  const nums = known.filter((x): x is number => x !== null);
  const least = nums.length ? Math.min(...nums) : null;
  // No highlight when every app has the same price (or only one app could be checked).
  const flat = known.length < 2 || known.every((x) => x === known[0]);
  return {
    item, on, packs, pack, short,
    meta: !on ? gt('row.have') : gone ? gt('row.not_on', { store: shop }) : pack,
    price: !on ? '₹0' : mine === undefined ? '—' : gone ? gt('row.missing') : rs(costOf(mine, item, p)),
    missing: gone,
    across: stores.map((s) => {
      const x = priceAt(s.id);
      return {
        id: s.id, name: s.name,
        price: x === undefined ? '—' : x === null ? gt('row.none') : rs(costOf(x, item, p)),
        cheapest: !flat && x !== null && x !== undefined && x === least,
      };
    }),
  };
}

// ─── Cart sheet ───────────────────────────────────────────────────────────────────────────────

/** What the selected app can take: the cart, less what it doesn't sell. */
export function fillable(list: GroceryList, p: Picks, q: StoreQuote): GroceryItem[] {
  return inCart(list, p).filter((i) => q.prices[i.id] !== undefined && !q.unavailable.includes(i.id));
}

/** The "ready" summary from what actually went in: added items, fees, time, and anything left out. */
export function readyRows(args: {
  added: readonly GroceryItem[];
  ranOut: readonly GroceryItem[];
  notSold: readonly GroceryItem[];
  quote: StoreQuote;
  picks: Picks;
  shop: string;
}): { a: string; b: string }[] {
  const { added, ranOut, notSold, quote, picks, shop } = args;
  const s = storeSum(quote, added, picks);
  const rows = [
    { a: plural(added.length), b: rs(s.total) },
    {
      a: gt('cart.fees'),
      b: s.free ? gt('cart.free', { fee: rs(quote.fees.handling_paise) }) : gt('cart.with_delivery', { fee: rs(quote.fees.handling_paise + quote.fees.delivery_paise) }),
    },
    { a: gt('cart.arrives'), b: gt('cart.mins', { mins: quote.delivery_mins }) },
  ];
  if (notSold.length) rows.push({ a: gt('cart.not_on', { store: shop }), b: notSold.map((x) => x.name).join(', ') });
  if (ranOut.length) rows.push({ a: gt('cart.ran_out'), b: ranOut.map((x) => x.name).join(', ') });
  return rows;
}

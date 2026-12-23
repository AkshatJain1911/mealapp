/**
 * Order status: not ordered → sent to app → bought. Pure.
 *
 * "Open … to pay" on /groceries (the main order) or on the week's "For your new meals" sheet (an
 * extra order, after the main one is bought) only says the cart went to the app. Today then asks
 * whether the order went through, for those items only; it is never assumed.
 *
 * - Sent items count as covered only until the user answers. "Yes" makes them bought, "Not yet"
 *   puts them back on the to-buy list. They are never called spare.
 * - An order's app saving ("You save ₹X") is counted once, and only when the user says yes.
 * - A later order that doesn't go through never touches what an earlier one bought: every confirmed
 *   order stays in `history`, and `bought` only ever grows from confirmations.
 * - The main order moves the grocery baseline (from then on the week compares against what was
 *   ordered). "Not yet" on it puts the earlier baseline back.
 */
import { NO_ORDER, type AppDoc, type Baseline, type ConfirmedOrder, type Order, type OrderKind, type SentOrder } from '@/store/doc';

const add = (a: Readonly<Record<string, number>>, b: Readonly<Record<string, number>>): Record<string, number> => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = (out[k] ?? 0) + v;
  return out;
};

/** Main while nothing is bought this week; extra after. Re-sending before an answer keeps the kind. */
export const kindFor = (o: Order): OrderKind => (o.status === 'sent' ? o.sent?.kind ?? 'main' : o.status === 'bought' ? 'extra' : 'main');

export function sendToApp(o: Order, sent: SentOrder): Order {
  return { ...o, status: 'sent', sent: { ...sent, kind: sent.kind ?? kindFor(o) } };
}

export const orderId = (s: SentOrder): string => `${s.store}@${s.at}`;

export function confirmBought(o: Order): Order {
  if (o.status !== 'sent' || !o.sent) return o;
  const s = o.sent;
  const done: ConfirmedOrder = { id: orderId(s), kind: s.kind ?? 'main', store: s.store, items: s.items, total_paise: s.total_paise, saving_paise: Math.max(0, s.saving_paise ?? 0), ...(s.saving_vs ? { saving_vs: s.saving_vs } : {}), at: s.at };
  const home = s.home ? add(o.home ?? {}, s.home) : o.home;
  return { status: 'bought', sent: null, bought: add(o.bought, s.items), missing: s.missing.filter((id) => !(id in s.items)), history: [...o.history, done], ...(home ? { home } : {}) };
}

/** "Not yet": back to what it was before the cart went to the app. What earlier orders bought stays. */
export function notYet(o: Order): Order {
  return { ...o, status: Object.keys(o.bought).length ? 'bought' : 'none', sent: null };
}

/** "I have everything": everything still on the list counts as bought. */
export function haveEverything(o: Order, items: Readonly<Record<string, number>>): Order {
  return { status: 'bought', sent: null, bought: add(o.bought, items), missing: [], history: o.history, ...(o.home ? { home: o.home } : {}) };
}

export const isBought = (o: Order): boolean => o.status === 'bought';
export { NO_ORDER };

// ─── On the whole document: the order, the baseline and money saved move together ─────────────

/** Send a cart. A main order sets the baseline to `now` (what the plan needs as ordered). */
export function sendOrder(doc: AppDoc, sent: SentOrder, now: Baseline | null): AppDoc {
  const w = doc.week;
  const kind = sent.kind ?? kindFor(w.order);
  const main = kind === 'main';
  // Re-sending a main order before an answer keeps the baseline it first replaced.
  const before = w.order.status === 'sent' && w.order.sent?.baseline_before !== undefined ? w.order.sent.baseline_before : w.baseline;
  const s: SentOrder = { ...sent, kind, ...(main ? { baseline_before: before } : {}) };
  return { ...doc, week: { ...w, order: sendToApp(w.order, s), baseline: main && now ? now : w.baseline } };
}

/** "Yes, it went through": bought, and its app saving (if any) counted once. */
export function confirmOrder(doc: AppDoc, at: string): AppDoc {
  const w = doc.week;
  if (w.order.status !== 'sent' || !w.order.sent) return doc;
  const order = confirmBought(w.order);
  const done = order.history[order.history.length - 1]!;
  const key = `${w.week_of}|order:${done.id}`;
  const savings = done.saving_paise > 0 && !doc.savings.some((e) => e.key === key)
    ? [...doc.savings, { week_of: w.week_of, kind: 'app' as const, key, paise: done.saving_paise, at, store: done.store, ...(done.saving_vs ? { vs: done.saving_vs } : {}) }]
    : doc.savings;
  return { ...doc, savings, week: { ...w, order } };
}

/** "Not yet": the items go back on the list; a main order's baseline goes back too. */
export function declineOrder(doc: AppDoc): AppDoc {
  const w = doc.week;
  const s = w.order.sent;
  const baseline = w.order.status === 'sent' && s && (s.kind ?? 'main') === 'main' && s.baseline_before !== undefined ? s.baseline_before : w.baseline;
  return { ...doc, week: { ...w, order: notYet(w.order), baseline } };
}

/** "I have everything": bought, and the week compares from here. */
export function haveEverythingDoc(doc: AppDoc, items: Readonly<Record<string, number>>, now: Baseline | null): AppDoc {
  const w = doc.week;
  const first = w.order.status === 'none';
  return { ...doc, week: { ...w, order: haveEverything(w.order, items), baseline: first && now ? now : w.baseline } };
}

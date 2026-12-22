/**
 * Order status: not ordered → sent to app → bought. Pure.
 *
 * "Open … to pay" on /groceries only says the cart went to the app. Today then asks whether the
 * order went through; it is never assumed. "Yes" makes it bought, "Not yet" goes back. "I have
 * everything" marks the whole list bought. Bought packs add up across orders in a week, and the
 * grocery list takes them off what it still asks for.
 */
import { NO_ORDER, type Order, type SentOrder } from '@/store/doc';

const add = (a: Readonly<Record<string, number>>, b: Readonly<Record<string, number>>): Record<string, number> => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = (out[k] ?? 0) + v;
  return out;
};

export function sendToApp(o: Order, sent: SentOrder): Order {
  return { ...o, status: 'sent', sent };
}

export function confirmBought(o: Order): Order {
  if (o.status !== 'sent' || !o.sent) return o;
  return { status: 'bought', sent: null, bought: add(o.bought, o.sent.items), missing: o.sent.missing.filter((id) => !(id in o.sent!.items)) };
}

/** "Not yet": back to what it was before the cart went to the app. */
export function notYet(o: Order): Order {
  return { ...o, status: Object.keys(o.bought).length ? 'bought' : 'none', sent: null };
}

/** "I have everything": everything still on the list counts as bought. */
export function haveEverything(o: Order, items: Readonly<Record<string, number>>): Order {
  return { status: 'bought', sent: null, bought: add(o.bought, items), missing: [] };
}

export const isBought = (o: Order): boolean => o.status === 'bought';
export { NO_ORDER };

/**
 * What the grocery screen needs from a quick-commerce app. Instamart is live (store/instamart.ts); the
 * mocks (store/mock.ts) are for tests and the design's reference list.
 *
 * Ids follow CLAUDE.md's GroceryProvider ('swiggy' is Instamart). Money is integer paise.
 */
import type { BaseUnit } from '@mealapp/data';

export type StoreId = 'swiggy' | 'blinkit' | 'zepto';

/** One line to price: the suggested amount of an item, as whole packs. */
export interface QuoteItem {
  id: string;
  name: string;
  unit: BaseUnit;
  pack_size: number;
  packs: number;
  /** What must be covered, in `unit`, for an app whose packs are its own sizes. Absent: all the packs. */
  amount?: number;
}

/** The product an app would sell for an item: what the row shows, and what goes in the cart. */
export interface StoreLine {
  spin_id: string;
  sku_id: string;
  name: string;
  /** One pack, as the app writes it: "500 g". */
  pack: string;
  count: number;
}

export interface StoreAddress {
  id: string;
  label: string;
  line: string;
}

/** Nothing went wrong: the user has to do something first. */
export class StoreNeeds extends Error {
  constructor(readonly need: 'connect' | 'address', readonly addresses: readonly StoreAddress[] = []) {
    super(need);
  }
}

export interface StoreFees {
  /** Charged on every order. */
  handling_paise: number;
  /** Charged when the goods come to less than `free_delivery_from_paise`. */
  delivery_paise: number;
  free_delivery_from_paise: number;
}

export interface StoreQuote {
  store: StoreId;
  /** ISO time the prices were checked. */
  checked_at: string;
  /** Minutes to the door, as the app promises it. Null: it doesn't say. */
  delivery_mins: number | null;
  /** Price of each available item at its suggested amount (all its packs), in paise. */
  prices: Readonly<Record<string, number>>;
  /** Items the app doesn't sell, or has run out of, at this address. */
  unavailable: readonly string[];
  fees: StoreFees;
  /** Live prices: the product behind each one. Its fees aren't known until the cart is filled. */
  lines?: Readonly<Record<string, StoreLine>>;
}

/** One line to add: an item and how many packs of it (the stepper). */
export interface CartItem {
  id: string;
  qty: number;
  /** A live app's own product, with `count` already what the stepper says. */
  line?: StoreLine;
}

export type FillEvent = { id: string; status: 'added' | 'out_of_stock' };

export interface FillResult {
  added: string[];
  out_of_stock: string[];
  cancelled: boolean;
  /** In the cart, but fewer than asked for. */
  reduced?: string[];
  /** The user's own things, already in the cart and still there. */
  kept?: number;
  /** The app's own bill, charges included, as it writes it. */
  to_pay?: string | null;
}

export interface StoreProvider {
  readonly id: StoreId;
  readonly name: string;
  /** Can fill a cart in the user's own account (only Swiggy has an open programme in v1). */
  readonly canAutomate: boolean;
  /** Prices are made up (a mock). The screen labels them "Sample prices". */
  readonly sample: boolean;
  getQuote(items: readonly QuoteItem[], opts?: { signal?: AbortSignal; pincode?: string }): Promise<StoreQuote>;
  /** Puts the items in the cart, reporting each. Stops when `signal` aborts. Never places an order. */
  fillCart(items: readonly CartItem[], opts: { signal: AbortSignal; onItem: (e: FillEvent) => void }): Promise<FillResult>;
}

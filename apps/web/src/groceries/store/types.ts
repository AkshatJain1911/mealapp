/**
 * What the grocery screen needs from a quick-commerce app. Mock providers implement it now
 * (store/mock.ts); real adapters (Swiggy MCP first) implement the same shape later.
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
  /** Minutes to the door, as the app promises it. */
  delivery_mins: number;
  /** Price of each available item at its suggested amount (all its packs), in paise. */
  prices: Readonly<Record<string, number>>;
  /** Items the app doesn't sell, or has run out of, at this address. */
  unavailable: readonly string[];
  fees: StoreFees;
}

/** One line to add: an item and how many of its suggested amounts (the stepper). */
export interface CartItem {
  id: string;
  qty: number;
}

export type FillEvent = { id: string; status: 'added' | 'out_of_stock' };

export interface FillResult {
  added: string[];
  out_of_stock: string[];
  cancelled: boolean;
}

export interface StoreProvider {
  readonly id: StoreId;
  readonly name: string;
  /** Can fill a cart in the user's own account (only Swiggy has an open programme in v1). */
  readonly canAutomate: boolean;
  /** Prices are made up (a mock). The screen labels them "Sample prices". */
  readonly sample: boolean;
  getQuote(items: readonly QuoteItem[], opts?: { signal?: AbortSignal; pincode?: string }): Promise<StoreQuote>;
  /** Adds items one by one, reporting each. Stops when `signal` aborts. Never places an order. */
  fillCart(items: readonly CartItem[], opts: { signal: AbortSignal; onItem: (e: FillEvent) => void }): Promise<FillResult>;
}

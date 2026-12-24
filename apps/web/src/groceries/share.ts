/** The list in Hindi, as the sabziwala or whoever shops gets it on WhatsApp. Pure. */
import { packText, packsOf, type Picks } from './compare';
import type { GroceryItem } from './types';

export interface ShareRow {
  id: string;
  name: string;
  pack: string;
}

/** "आलू, 3 किलो"; with a pack more on the stepper, "4 किलो". */
export function shareRows(items: readonly GroceryItem[], p: Picks): ShareRow[] {
  return items.map((i) => ({ id: i.id, name: i.name_hi, pack: packText(i, packsOf(p, i)).hi }));
}

export const shareText = (rows: readonly ShareRow[]): string => rows.map((r) => `${r.name}: ${r.pack}`).join('\n');

/** The same in English, to paste or look at while searching in the app: "Onions, 2 kg". */
export const copyText = (items: readonly GroceryItem[], p: Picks): string => items.map((i) => `${i.name}, ${packText(i, packsOf(p, i)).en}`).join('\n');

/** wa.me with no number: WhatsApp asks who to send it to. */
export const shareUrl = (rows: readonly ShareRow[]): string => `https://wa.me/?text=${encodeURIComponent(shareText(rows))}`;

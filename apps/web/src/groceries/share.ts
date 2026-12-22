/** The list in Hindi, as the sabziwala or whoever shops gets it on WhatsApp. Pure. */
import { qtyOf, type Picks } from './compare';
import type { GroceryItem } from './types';

export interface ShareRow {
  id: string;
  name: string;
  pack: string;
}

/** "आलू, 3 किलो"; with the stepper above 1, "2 x 3 किलो". */
export function shareRows(items: readonly GroceryItem[], p: Picks): ShareRow[] {
  return items.map((i) => {
    const q = qtyOf(p, i.id);
    return { id: i.id, name: i.name_hi, pack: q > 1 ? `${q} x ${i.pack_label_hi}` : i.pack_label_hi };
  });
}

export const shareText = (rows: readonly ShareRow[]): string => rows.map((r) => `${r.name}: ${r.pack}`).join('\n');

/** wa.me with no number: WhatsApp asks who to send it to. */
export const shareUrl = (rows: readonly ShareRow[]): string => `https://wa.me/?text=${encodeURIComponent(shareText(rows))}`;

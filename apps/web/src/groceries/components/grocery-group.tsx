import { gt, type GroceryKey } from '@/i18n/groceries';
import type { GroupId } from '../catalog';
import type { RowModel } from '../compare';
import type { GroceryItem } from '../types';
import { GroceryRow } from './grocery-row';
import { SabziwalaCard } from './sabziwala-card';

export interface RowHandlers {
  onToggle: (id: string) => void;
  onMore: (id: string) => void;
  onLess: (id: string) => void;
  onPlus: (id: string) => void;
}

/**
 * A group of the list. Veg and fruit can go to the sabziwala instead: then the group shows the green
 * card in place of its rows. Other groups count what's being bought ("10 of 12").
 */
export function GroceryGroup({ id, rows, open, local, handlers, onLocal, onSendVeg, onPutBack }: {
  /** 'new': "New for your changes", shown first. */
  id: GroupId | 'new';
  rows: readonly RowModel[];
  open: string | null;
  local: boolean;
  handlers: RowHandlers;
  onLocal: () => void;
  onSendVeg: () => void;
  onPutBack: () => void;
}) {
  const veg = id === 'veg';
  const buying: GroceryItem[] = rows.filter((r) => r.on).map((r) => r.item);
  return (
    <section className="mt-[18px]">
      <div className="flex min-h-11 items-center justify-between gap-[10px]">
        <h2 className="m-0 text-[20px] font-extrabold tracking-[-0.6px]">{gt(`group.${id}` as GroceryKey)}</h2>
        {veg && !local && (
          <button type="button" onClick={onLocal} className="h-11 rounded-[22px] border-0 bg-[#DCF0D2] px-4 text-[13px] font-bold text-[#16301A]">
            {gt('local.button')}
          </button>
        )}
        {!veg && <span className="text-[13px] font-medium text-[#5A5A50]">{gt('count', { n: buying.length, total: rows.length })}</span>}
      </div>
      {veg && local && <SabziwalaCard buying={buying} onSend={onSendVeg} onPutBack={onPutBack} />}
      {/* Kept (empty) under the sabziwala card: the design's spacing includes its 6px top margin. */}
      <div className="mt-[6px] flex flex-col gap-[6px]">
        {!(veg && local) &&
          rows.map((r) => (
            <GroceryRow
              key={r.item.id}
              row={r}
              open={open === r.item.id}
              onToggle={() => handlers.onToggle(r.item.id)}
              onMore={() => handlers.onMore(r.item.id)}
              onLess={() => handlers.onLess(r.item.id)}
              onPlus={() => handlers.onPlus(r.item.id)}
            />
          ))}
      </div>
    </section>
  );
}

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
    <section className="mt-[22px]">
      <div className="flex min-h-11 items-center justify-between gap-[10px]">
        <h2 className="m-0 text-[22px] max-[374px]:text-[19px] font-bold tracking-[-0.7px]">{gt(`group.${id}` as GroceryKey)}</h2>
        {veg && !local && (
          <button type="button" onClick={onLocal} className="h-11 rounded-[22px] border-0 bg-card px-4 max-[374px]:px-3 text-[13px] whitespace-nowrap font-bold text-ink">
            {gt('local.button')}
          </button>
        )}
        {!veg && <span className="text-[13px] font-medium text-muted">{gt('count', { n: buying.length, total: rows.length })}</span>}
      </div>
      {veg && local && <SabziwalaCard buying={buying} onSend={onSendVeg} onPutBack={onPutBack} />}
      {/* Kept (empty) under the sabziwala card: the design's spacing includes its 6px top margin. */}
      <div className="mt-1 flex flex-col gap-[2px]">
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

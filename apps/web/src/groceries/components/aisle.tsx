import type { CSSProperties, ReactNode } from 'react';
import { gt, items, type GroceryKey } from '@/i18n/groceries';
import type { GroupId } from '../catalog';
import type { RowModel } from '../compare';
import { GroceryItemTile } from './grocery-item';
import { SabziwalaCard } from './sabziwala-card';

export type AisleId = GroupId | 'new' | 'basics';

/** Each aisle's own colour, from the kitchen: leaf, curd, chilli, haldi, kokum. */
export const AISLE_LOOK: Readonly<Record<AisleId, { bg: string; ink: string; soft: string }>> = {
  new: { bg: '#CDF56A', ink: '#12180A', soft: 'rgb(18 24 10 / 0.12)' },
  veg: { bg: '#1D5A33', ink: '#F6F4E6', soft: 'rgb(255 255 255 / 0.14)' },
  dairy: { bg: '#F1E8D6', ink: '#1D1A12', soft: 'rgb(29 26 18 / 0.08)' },
  protein: { bg: '#B8421F', ink: '#FFF4E8', soft: 'rgb(255 255 255 / 0.16)' },
  grain: { bg: '#E8AE34', ink: '#231803', soft: 'rgb(35 24 3 / 0.12)' },
  snack: { bg: '#5E2347', ink: '#FCEEF4', soft: 'rgb(255 255 255 / 0.14)' },
  basics: { bg: '#242420', ink: '#F6F4EC', soft: 'rgb(255 255 255 / 0.12)' },
};

/** A coloured card for one aisle. The next one slides up over it as the page scrolls (aisle-stack.tsx). */
export function Aisle({ id, title, aside, children }: { id: AisleId; title: string; aside?: ReactNode; children: ReactNode }) {
  const c = AISLE_LOOK[id];
  return (
    <section data-aisle={id} className="aisle rounded-t-[32px] px-4 pt-5 pb-[46px] text-(--a-ink)" style={{ '--a-bg': c.bg, '--a-ink': c.ink, '--a-soft': c.soft, background: c.bg } as CSSProperties}>
      <div className="flex min-h-9 items-center justify-between gap-3 px-1 pb-4">
        <h2 className="m-0 min-w-0 text-[23px] leading-[1.1] font-semibold max-[374px]:text-[19px] tracking-[-0.9px]">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Veg and fruit can go to the sabziwala instead: then what to do with that list stands in place of its items. */
export function ItemAisle({ id, rows, open, local = false, onToggle, onMore, onLocal, onSendVeg, onPutBack }: {
  id: GroupId | 'new';
  rows: readonly RowModel[];
  open: string | null;
  local?: boolean;
  onToggle: (id: string) => void;
  onMore: (id: string) => void;
  onLocal: () => void;
  onSendVeg: () => void;
  onPutBack: () => void;
}) {
  const buying = rows.filter((r) => r.on).map((r) => r.item);
  const aside = id !== 'veg'
    ? <span className="shrink-0 text-[13px] font-medium opacity-80">{items(buying.length)}</span>
    : !local && (
      <button type="button" onClick={onLocal} className="relative h-9 shrink-0 rounded-full border-0 bg-(--a-soft) px-[14px] text-[13px] font-semibold whitespace-nowrap text-(--a-ink) before:absolute before:inset-x-0 before:-inset-y-1 before:content-['']">
        {gt('local.button')}
      </button>
    );
  return (
    <Aisle id={id} title={gt(`group.${id}` as GroceryKey)} aside={aside}>
      {id === 'veg' && local ? <SabziwalaCard buying={buying} onSend={onSendVeg} onPutBack={onPutBack} /> : (
        <div className={`grid gap-x-1 gap-y-[6px] ${rows.length < 3 ? 'grid-cols-2 [--spot:124px]' : rows.length === 3 ? 'grid-cols-3 [--spot:98px] max-[374px]:[--spot:80px]' : 'grid-cols-4 max-[374px]:grid-cols-3'}`}>
          {rows.map((r, i) => <GroceryItemTile key={r.item.id} row={r} n={i} open={open === r.item.id} onToggle={() => onToggle(r.item.id)} onMore={() => onMore(r.item.id)} />)}
        </div>
      )}
    </Aisle>
  );
}

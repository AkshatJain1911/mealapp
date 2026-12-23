'use client';

import { gt, items as countText } from '@/i18n/groceries';
import { CloseButton, Sheet } from '@/plan/components/sheet';
import type { RowModel } from '../compare';
import { CartLines } from './cart-lines';
import { Money } from './money';
import { PackStepper } from './pack-stepper';

/** Tapping the cart: everything in it, to change before ordering. What is taken out stays, struck out, until it closes. */
export function CartItemsSheet({ rows, total, sample, orderText, canOrder, onOrder, onLess, onPlus, onAdd, onClose }: {
  rows: readonly RowModel[];
  /** Null while prices are still coming. */
  total: number | null;
  sample: boolean;
  orderText: string;
  canOrder: boolean;
  onOrder: () => void;
  onLess: (id: string) => void;
  onPlus: (id: string) => void;
  onAdd: (id: string) => void;
  onClose: () => void;
}) {
  const title = gt('cart.yours');
  return (
    <Sheet
      label={title}
      onClose={onClose}
      className="flex h-[min(760px,calc(100%-24px))] flex-col rounded-t-[34px] bg-[#141511] text-ink"
      style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}
    >
      {(grab) => (
        <>
          <div {...grab} className="flex shrink-0 items-start gap-3 px-5 pt-5 pb-2">
            <div className="min-w-0 flex-1">
              <h2 className="m-0 text-[25px] leading-[1.12] font-semibold tracking-[-1px]">{title}</h2>
              <p aria-live="polite" className="mt-1 mb-0 text-[14px] text-muted">{countText(rows.filter((r) => r.on).length)}</p>
            </div>
            <CloseButton onClose={onClose} />
          </div>
          <div className="gr-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5">
            {rows.length === 0 && <p className="mt-10 text-center text-[15px] text-muted">{gt('cart.empty')}</p>}
            <CartLines
              rows={rows}
              side={(r) => (r.on
                ? <PackStepper amount={r.short} item={r.item.name} onLess={() => onLess(r.item.id)} onPlus={() => onPlus(r.item.id)} />
                : <button type="button" onClick={() => onAdd(r.item.id)} aria-label={`${gt('dish.add')} ${r.item.name}`} className="press-pop h-11 shrink-0 rounded-full border-0 bg-ink px-5 text-[14px] font-semibold text-paper">+ {gt('dish.add')}</button>)}
            />
          </div>
          <div className="flex shrink-0 items-center gap-3 border-0 border-t border-solid border-ink/10 px-5 pt-4">
            <div className="min-w-0 flex-1">
              <div className="text-[23px] leading-[1.1] font-semibold tracking-[-0.9px] tabular-nums">{total === null ? '₹—' : <Money paise={total} />}</div>
              {sample && <div className="mt-[3px] text-[12px] text-muted">{gt('sample')}</div>}
            </div>
            <button type="button" onClick={onOrder} disabled={!canOrder} className={`press-pop h-[52px] shrink-0 rounded-full border-0 px-[18px] text-[15px] font-semibold text-cta-ink ${canOrder ? 'bg-cta' : 'bg-off'}`}>{orderText}</button>
          </div>
        </>
      )}
    </Sheet>
  );
}

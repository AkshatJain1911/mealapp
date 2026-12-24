import { gt } from '@/i18n/groceries';
import type { RowModel } from '../compare';
import { PackStepper } from './pack-stepper';

/** The opened item, at the top of the bar: what needs it, how many packs, and with live prices the product itself. */
export function ItemDetail({ row, onAdd, onLess, onPlus, onClose }: { row: RowModel; onAdd: () => void; onLess: () => void; onPlus: () => void; onClose: () => void }) {
  const { item } = row;
  return (
    <div key={item.id} className="gr-in mb-3 border-0 border-b border-solid border-ink/12 pb-3">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onClose} aria-label={gt('cart.close')} className="-ml-3 grid size-11 shrink-0 place-items-center border-0 bg-transparent">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 9l7 7 7-7" stroke="var(--color-muted)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <div className="-ml-2 min-w-0 flex-1">
          <div className="text-[16px] leading-[1.25] font-semibold tracking-[-0.3px]">{item.name}</div>
          <div className={`line-clamp-2 text-[13px] leading-[1.3] ${row.missing && row.on ? 'text-bad' : 'text-muted'}`}>{row.price && <span className="font-semibold text-ink tabular-nums">{row.price} </span>}{row.meta}</div>
        </div>
        {row.on
          ? <PackStepper amount={row.short} item={item.name} onLess={onLess} onPlus={onPlus} />
          : <button type="button" onClick={onAdd} className="press-pop h-11 shrink-0 rounded-full border-0 bg-ink px-5 text-[14px] font-semibold text-paper">+ {gt('dish.add')}</button>}
      </div>
      <p className="mt-1 mb-0 line-clamp-3 text-[13px] leading-[1.45] text-soft">{gt('row.for', { uses: item.uses })}{item.note ? ` ${item.note}` : ''}</p>
    </div>
  );
}

'use client';

import { gt } from '@/i18n/groceries';
import type { RowModel } from '../compare';
import { low } from '../text';
import { GroceryIcon } from './grocery-icon';

/**
 * One item. Tapping the row ticks or unticks it (it stays in place, greyed, at ₹0). Tapping the price
 * opens it: the price in each app (the cheapest in green, unless they're all the same), what needs
 * it, and the quantity.
 */
export function GroceryRow({ row, open, onToggle, onMore, onLess, onPlus }: {
  row: RowModel;
  open: boolean;
  onToggle: () => void;
  onMore: () => void;
  onLess: () => void;
  onPlus: () => void;
}) {
  const { item, on } = row;
  const priceInk = row.missing && on ? '#9C3A1C' : on ? '#14140F' : '#5A5A50';
  return (
    <div className="gr-t rounded-[24px]" style={{ background: on ? '#FFFFFF' : '#E6E4DC' }}>
      <div className="flex items-stretch">
        <button
          type="button"
          role="checkbox"
          aria-checked={on}
          onClick={onToggle}
          className="flex min-h-[68px] min-w-0 flex-1 basis-0 items-center gap-[11px] border-0 bg-transparent py-[9px] pr-0 pl-[14px] text-left text-[#14140F]"
        >
          <span
            aria-hidden="true"
            className="gr-t box-border flex size-[26px] shrink-0 items-center justify-center rounded-[9px] border-2 border-solid"
            style={{ borderColor: on ? '#14140F' : '#8A887C', background: on ? '#14140F' : 'transparent' }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" className="gr-t" style={{ opacity: on ? 1 : 0 }}>
              <path d="M4 12.500 9.500 18 20 6.500" stroke="#EFEDE7" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <GroceryIcon icon={item.icon} size={46} radius={16} tint={item.tint} className="gr-t" style={{ opacity: on ? 1 : 0.45 }} />
          <span className="min-w-0 flex-1 basis-0">
            <span className="gr-t block text-[16px] leading-[1.25] font-bold tracking-[-0.3px]" style={{ color: on ? '#14140F' : '#5A5A50' }}>
              {item.name}
            </span>
            <span className="mt-[2px] block text-[13px] leading-[1.3] text-[#5A5A50]">{row.meta}</span>
          </span>
        </button>
        <button
          type="button"
          onClick={onMore}
          aria-expanded={open}
          aria-label={gt('row.compare', { item: low(item.name) })}
          className="gr-t flex w-[78px] shrink-0 items-center justify-end gap-[5px] border-0 bg-transparent py-0 pr-[14px] pl-1"
          style={{ color: priceInk }}
        >
          <span className="text-right leading-[1.2] font-bold" style={{ fontSize: row.missing && on ? 12 : 15 }}>{row.price}</span>
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0 transition-transform duration-[180ms] motion-reduce:transition-none"
            style={{ transform: open ? 'rotate(180deg)' : 'none' }}
          >
            <path d="M5 9l7 7 7-7" stroke="#5A5A50" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      {open && (
        <div className="gr-in px-[14px] pt-1 pb-4">
          <div className="grid gap-[6px]" style={{ gridTemplateColumns: `repeat(${row.across.length}, minmax(0, 1fr))` }}>
            {row.across.map((a) => (
              <div key={a.id} className="rounded-[16px] px-3 py-[10px]" style={{ background: a.cheapest ? '#B8E0A8' : '#EFEDE7' }}>
                <div className="text-[12px] font-semibold text-[#4A4A41]">{a.name}</div>
                <div className="mt-px text-[16px] font-extrabold tracking-[-0.3px]">{a.price}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between gap-[14px]">
            <div className="text-[13px] leading-[1.45] text-[#4A4A41]">
              {gt('row.for', { uses: item.uses })}
              {item.note ? ` ${item.note}` : ''}
            </div>
            <div className="flex shrink-0 items-center rounded-[22px] bg-[#EFEDE7]">
              <button type="button" onClick={onLess} aria-label={gt('row.less')} className="size-11 border-0 bg-transparent text-[20px] font-bold text-[#14140F]">
                &minus;
              </button>
              <span className="min-w-4 text-center text-[16px] font-extrabold" aria-live="polite">{row.qty}</span>
              <button type="button" onClick={onPlus} aria-label={gt('row.more')} className="size-11 border-0 bg-transparent text-[20px] font-bold text-[#14140F]">
                +
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import type { CSSProperties } from 'react';
import { gt } from '@/i18n/groceries';
import type { RowModel } from '../compare';
import { GROCERY_PHOTOS } from '../grocery-photos';
import { low } from '../text';
import { GroceryIcon } from './grocery-icon';

/**
 * One thing on the shelf. Tapping its photo strikes it out (the household has it), and tapping again
 * brings it back. Tapping what's under it opens it in the bar below: what needs it, and how much to buy.
 */
export function GroceryItemTile({ row, open, n, onToggle, onMore }: {
  row: RowModel;
  open: boolean;
  /** Its place on the shelf, for the opening animation. */
  n: number;
  onToggle: () => void;
  onMore: () => void;
}) {
  const { item, on } = row;
  const photo = GROCERY_PHOTOS[item.id];
  return (
    <div className="shelf-item min-w-0 text-center" style={{ '--n': Math.min(n, 15) } as CSSProperties}>
      <button type="button" role="checkbox" aria-checked={on} onClick={onToggle} className="shelf-tap block w-full border-0 bg-transparent p-0 text-(--a-ink)">
        <span className="relative mx-auto block size-(--spot,72px)">
          <span data-cart-src={item.id} className={`shelf-photo grid size-full place-items-center overflow-hidden rounded-full bg-(--a-soft) ${on ? '' : 'shelf-photo-off'}`}>
            {photo
              // eslint-disable-next-line @next/next/no-img-element -- already about the size it is shown at
              ? <img src={photo.src} alt="" loading="lazy" decoding="async" draggable={false} className="size-full object-cover" />
              : <GroceryIcon id={item.id} icon={item.icon} size={50} radius={0} tint={item.tint} style={{ '--tile': 'transparent' } as CSSProperties} />}
          </span>
          {/* Struck out: a plus, to bring it back. */}
          <span aria-hidden="true" className={`shelf-badge ${on ? '' : 'shelf-badge-on'}`}>+</span>
        </span>
        <span className="relative mt-[7px] inline-block max-w-full text-[13px] leading-[1.2] font-semibold tracking-[-0.3px]">
          <span className={`gr-t ${on ? '' : 'opacity-55'}`}>{item.name}</span>
          <span aria-hidden="true" className={`word-strike ${on ? '' : 'word-strike-on'}`} />
        </span>
      </button>
      <button type="button" onClick={onMore} aria-expanded={open} aria-label={gt('row.open', { item: low(item.name) })} className="block min-h-[44px] w-full border-0 bg-transparent px-0 pt-[2px] pb-2 text-[11.5px] leading-[1.35] text-(--a-ink) tabular-nums">
        <span className={`gr-t block truncate ${on ? 'opacity-80' : 'opacity-50'}`}>{row.pack}</span>
        <span className={`gr-t inline-block rounded-full text-[13px] font-bold ${on ? '' : 'opacity-0'} ${open ? 'bg-(--a-ink) px-2 text-(--a-bg)' : ''}`}>
          {row.missing ? row.meta : row.wait ? <span className="price-wait" /> : row.price}
        </span>
      </button>
    </div>
  );
}

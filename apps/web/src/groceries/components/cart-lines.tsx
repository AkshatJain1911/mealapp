import type { CSSProperties, ReactNode } from 'react';
import { gt } from '@/i18n/groceries';
import { GROUPS } from '../catalog';
import type { RowModel } from '../compare';
import { GROCERY_PHOTOS } from '../grocery-photos';
import { GroceryIcon } from './grocery-icon';

/** What's in the cart, by aisle: photo, name, and whatever `side` puts at the end of the line. */
export function CartLines({ rows, side }: { rows: readonly RowModel[]; side: (r: RowModel) => ReactNode }) {
  return [...GROUPS.map((g) => g.id), 'basic' as const].map((id) => {
    const its = rows.filter((r) => r.item.section === id);
    if (!its.length) return null;
    return (
      <section key={id} className="pb-3">
        <h3 className="m-0 pt-3 pb-1 text-[13px] font-semibold text-muted">{gt(id === 'basic' ? 'cart.basics' : `group.${id}`)}</h3>
        {its.map((r) => {
          const photo = GROCERY_PHOTOS[r.item.id];
          return (
            <div key={r.item.id} className="flex min-h-[64px] items-center gap-3">
              <span className={`shelf-photo grid size-[46px] shrink-0 place-items-center overflow-hidden rounded-full bg-ink/10 ${r.on ? '' : 'shelf-photo-off'}`}>
                {photo
                  // eslint-disable-next-line @next/next/no-img-element -- already about the size it is shown at
                  ? <img src={photo.src} alt="" decoding="async" className="size-full object-cover" />
                  : <GroceryIcon id={r.item.id} icon={r.item.icon} size={34} radius={0} tint={r.item.tint} style={{ '--tile': 'transparent' } as CSSProperties} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="relative inline-block max-w-full text-[15.5px] leading-[1.25] font-semibold tracking-[-0.3px]">
                  <span className={r.on ? '' : 'opacity-55'}>{r.item.name}</span>
                  <span aria-hidden="true" className={`word-strike ${r.on ? '' : 'word-strike-on'}`} />
                </span>
                {r.on && (r.missing || r.price) && (
                  <span className="mt-[2px] line-clamp-2 text-[13px] leading-[1.3] text-muted tabular-nums">{r.price && <span className="font-semibold text-ink">{r.price} </span>}{r.meta}</span>
                )}
              </span>
              {side(r)}
            </div>
          );
        })}
      </section>
    );
  });
}

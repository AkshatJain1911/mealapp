'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { gt } from '@/i18n/groceries';
import { formatPaise } from '@/i18n';
import { MiniPlate } from '@/plan/components/mini-plate';
import { displayName } from '@/plan/planner-source';
import { planSource } from '@/plan/source';
import { SIDES, needText, whenText, type DishLine, type DishNeed } from '../by-dish';
import type { RowModel } from '../compare';
import { GROCERY_PHOTOS } from '../grocery-photos';
import { AISLE_LOOK, type AisleId } from './aisle';
import { GroceryIcon } from './grocery-icon';
import { PackStepper } from './pack-stepper';

/** Card colours, taken in turn along the strip so neighbours never match. */
const COLOURS: readonly AisleId[] = ['veg', 'protein', 'grain', 'snack', 'dairy'];
const nameOf = (id: string) => (id === SIDES ? gt('dish.sides') : displayName(planSource.dish(id)?.name ?? id));

function DishPlate({ id, size }: { id: string; size: number }) {
  // eslint-disable-next-line @next/next/no-img-element -- already about the size it is shown at
  if (id === SIDES) return <img src={GROCERY_PHOTOS.curd!.src} alt="" width={size} height={size} className="block rounded-full object-cover" style={{ width: size, height: size }} />;
  return <MiniPlate dish={planSource.dish(id) ?? null} size={size} />;
}

export interface DishShopProps {
  dishes: readonly DishNeed[];
  at: string;
  onAt: (id: string) => void;
  rowOf: (line: DishLine) => RowModel;
  /** Veg and fruit are going to the sabziwala, not in the cart. */
  local: boolean;
  onToggle: (id: string) => void;
  onLess: (id: string) => void;
  onPlus: (id: string) => void;
  onBasic: (id: string) => void;
  basicPrice: (id: string) => number | null;
}

/** The week's dishes in a row, and under them what the chosen one takes, each with how much of it to buy. */
export function DishShop({ dishes, at, onAt, rowOf, local, onToggle, onLess, onPlus, onBasic, basicPrice }: DishShopProps) {
  const strip = useRef<HTMLDivElement>(null);
  const k = Math.max(0, dishes.findIndex((d) => d.id === at));
  const dish = dishes[k]!;
  const next = dishes[k + 1];
  const look = AISLE_LOOK[COLOURS[k % COLOURS.length]!];

  useEffect(() => {
    const el = strip.current?.querySelector<HTMLElement>('[aria-pressed=true]');
    if (!el || !strip.current) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    strip.current.scrollTo({ left: el.offsetLeft - (strip.current.clientWidth - el.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
  }, [k]);

  const go = (id: string) => {
    onAt(id);
    const page = strip.current?.closest('.gr-scroll');
    if (page && page.scrollTop > strip.current!.offsetTop) page.scrollTo({ top: strip.current!.offsetTop });
  };

  return (
    <>
      <div ref={strip} role="group" aria-label={gt('dish.pick')} className="gr-scroll relative mt-3 flex shrink-0 items-start gap-[6px] overflow-x-auto px-4 pb-3">
        {dishes.map((d) => {
          const on = d.id === dish.id;
          return (
            <button key={d.id} type="button" aria-pressed={on} onClick={() => go(d.id)} className="w-[78px] shrink-0 border-0 bg-transparent p-0 pt-2 text-center">
              <span className={`dish-pick mx-auto block w-[60px] rounded-full ${on ? 'dish-pick-on' : ''}`}><DishPlate id={d.id} size={60} /></span>
              <span className={`gr-t mt-[9px] line-clamp-2 text-[12px] leading-[1.2] tracking-[-0.2px] ${on ? 'font-semibold text-ink' : 'font-medium text-muted'}`}>{nameOf(d.id)}</span>
            </button>
          );
        })}
      </div>

      <section key={dish.id} aria-label={nameOf(dish.id)} className="dish-card min-h-[420px] shrink-0 grow rounded-t-[32px] px-5 pt-5 pb-[52px] text-(--a-ink)" style={{ '--a-bg': look.bg, '--a-ink': look.ink, '--a-soft': look.soft, background: look.bg } as CSSProperties}>
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="m-0 text-[25px] leading-[1.1] font-semibold tracking-[-1px] text-balance">{nameOf(dish.id)}</h2>
            <p className="mt-[6px] mb-0 text-[13.5px] leading-[1.4] opacity-85">{whenText(dish)}</p>
          </div>
          <span className="dish-spin block shrink-0 rounded-full shadow-[0_14px_26px_-6px_rgb(0_0_0/0.5)]"><DishPlate id={dish.id} size={88} /></span>
        </div>

        <div className="mt-2">
          {dish.lines.map((line, n) => {
            const r = rowOf(line);
            const { item, on } = r;
            const photo = GROCERY_PHOTOS[item.id];
            const away = local && item.section === 'veg';
            return (
              <div key={item.id} className="dish-line flex min-h-[74px] items-center gap-2" style={{ '--n': Math.min(n, 9) } as CSSProperties}>
                <button type="button" role="checkbox" aria-checked={on} onClick={() => onToggle(item.id)} className="shelf-tap flex min-w-0 flex-1 items-center gap-3 border-0 bg-transparent p-0 py-2 text-left text-inherit">
                  <span data-cart-src={item.id} className={`shelf-photo grid size-[54px] shrink-0 place-items-center overflow-hidden rounded-full bg-(--a-soft) ${on ? '' : 'shelf-photo-off'}`}>
                    {photo
                      // eslint-disable-next-line @next/next/no-img-element -- already about the size it is shown at
                      ? <img src={photo.src} alt="" decoding="async" draggable={false} className="size-full object-cover" />
                      : <GroceryIcon id={item.id} icon={item.icon} size={38} radius={0} tint={item.tint} style={{ '--tile': 'transparent' } as CSSProperties} />}
                  </span>
                  <span className="min-w-0">
                    <span className="relative inline-block max-w-full text-[16px] leading-[1.2] font-semibold tracking-[-0.4px]">
                      <span className={`gr-t ${on ? '' : 'opacity-55'}`}>{item.name}</span>
                      <span aria-hidden="true" className={`word-strike ${on ? '' : 'word-strike-on'}`} />
                    </span>
                    <span className={`gr-t mt-[3px] block text-[12.5px] leading-[1.35] ${on ? 'opacity-85' : 'opacity-60'}`}>
                      <span className="block">{gt('dish.takes', { amount: needText(line.need, item.unit) })}</span>
                      {line.others > 0 && <span className="block opacity-80">{gt(line.others === 1 ? 'dish.shared_one' : 'dish.shared', { n: line.others })}</span>}
                    </span>
                  </span>
                </button>
                <div className="flex w-[118px] shrink-0 flex-col items-center">
                  {on ? (
                    <>
                      <PackStepper amount={r.short} item={item.name} onLess={() => onLess(item.id)} onPlus={() => onPlus(item.id)} />
                      <span className="mt-px text-[12.5px] leading-[1.2] font-semibold tabular-nums">{away ? gt('dish.sabziwala') : r.price === '—' ? <span className="price-wait" /> : r.price}</span>
                    </>
                  ) : (
                    <button type="button" onClick={() => onToggle(item.id)} aria-label={`${gt('dish.add')} ${item.name}`} className="press-pop h-11 rounded-full border-0 bg-(--a-ink) px-5 text-[14px] font-semibold text-(--a-bg)">+ {gt('dish.add')}</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {dish.basics.length > 0 && (
          <div className="mt-4 border-0 border-t border-solid border-(--a-soft) pt-4">
            <p className="m-0 text-[13px] leading-[1.4] opacity-85">{gt('dish.basics')}</p>
            <div className="mt-2 flex flex-wrap gap-x-2">
              {dish.basics.map((line) => {
                const r = rowOf(line);
                const price = basicPrice(line.item.id);
                return (
                  <button key={line.item.id} type="button" data-cart-src={line.item.id} aria-pressed={r.on} onClick={() => onBasic(line.item.id)} className="group h-11 border-0 bg-transparent p-0 text-(--a-ink)">
                    <span className={`gr-t flex h-9 items-center gap-[6px] rounded-full px-[13px] text-[13.5px] font-semibold ${r.on ? 'bg-(--a-ink) text-(--a-bg)' : 'bg-(--a-soft)'}`}>
                      <span aria-hidden="true">{r.on ? '✓' : '+'}</span>{line.item.name}{r.on && price !== null ? ` ${formatPaise(price)}` : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {next && (
          <button type="button" onClick={() => go(next.id)} className="press-pop mt-6 flex h-[60px] w-full items-center gap-3 rounded-full border-0 bg-(--a-soft) py-0 pr-5 pl-2 text-left text-(--a-ink)">
            <DishPlate id={next.id} size={44} />
            <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{gt('dish.next', { dish: nameOf(next.id) })}</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0"><path d="M4 12h16M13 5l7 7-7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        )}
      </section>
    </>
  );
}

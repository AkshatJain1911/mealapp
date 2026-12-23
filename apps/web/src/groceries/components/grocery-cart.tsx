'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { gt } from '@/i18n/groceries';
import type { GroceryItem } from '../types';

const LAND = 16;
const FLY_MS = 560;
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Throws a copy of the item's photo (or its tick) from the shelf into the cart, along an arc. */
function fly(from: HTMLElement, cart: HTMLElement, done: () => void) {
  // The page is pinned with a transform, so `fixed` is measured from it, not from the window.
  const host = document.querySelector('[data-cart-host]') ?? document.body;
  const h = host.getBoundingClientRect();
  const a = from.getBoundingClientRect();
  const b = cart.getBoundingClientRect();
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.className = 'pointer-events-none fixed z-40';
  Object.assign(layer.style, { left: `${a.left - h.left}px`, top: `${a.top - h.top}px` });
  const item = from.cloneNode(true) as HTMLElement;
  item.classList.remove('shelf-photo-off');
  Object.assign(item.style, { width: `${from.offsetWidth}px`, height: `${from.offsetHeight}px` });
  layer.append(item);
  host.append(layer);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  layer.animate([{ transform: 'none' }, { transform: `translateX(${dx}px)` }], { duration: FLY_MS, easing: 'cubic-bezier(0.4, 0, 0.7, 1)', fill: 'both' });
  const move = item.animate(
    [
      { transform: 'none', easing: 'cubic-bezier(0.2, 0.7, 0.5, 1)' },
      { transform: `translateY(${Math.min(0, dy) - 44}px) scale(1.12)`, offset: 0.34, easing: 'cubic-bezier(0.55, 0, 0.9, 0.6)' },
      { transform: `translateY(${dy}px) scale(${LAND / a.width})` },
    ],
    { duration: FLY_MS, fill: 'both' },
  );
  const end = () => {
    layer.remove();
    done();
  };
  move.finished.then(end, end);
}

const bump = (el: HTMLElement) => el.animate([{ transform: 'none' }, { transform: 'translateY(3px) scale(1.12, 0.9)' }, { transform: 'translateY(-2px) scale(0.98, 1.05)' }, { transform: 'none' }], { duration: 360, easing: 'ease-out' });

/** One more pack of something already in the cart: it is thrown in too. */
export function throwInCart(id: string) {
  const cart = document.querySelector<HTMLElement>('[data-cart]');
  const from = document.querySelector<HTMLElement>(`[data-cart-src="${CSS.escape(id)}"]`);
  if (cart && from && !still()) fly(from, cart, () => bump(cart));
}

/** The cart in the bar, with how many things are in it. Tapping it shows them. An item brought back or added is thrown in. */
export function GroceryCart({ items, label, onOpen }: { items: readonly GroceryItem[]; label: string; onOpen: () => void }) {
  const cart = useRef<HTMLButtonElement>(null);
  const before = useRef<ReadonlySet<string> | null>(null);

  useEffect(() => () => document.querySelectorAll('[data-cart-host] > .fixed.z-40').forEach((x) => x.remove()), []);

  useLayoutEffect(() => {
    const was = before.current;
    const now = new Set(items.map((i) => i.id));
    before.current = now;
    const el = cart.current;
    if (!was || !el || still()) return;
    const added = [...now].filter((id) => !was.has(id));
    if (!added.length && now.size === was.size) return;
    const src = added.length === 1 ? document.querySelector<HTMLElement>(`[data-cart-src="${CSS.escape(added[0]!)}"]`) : null;
    if (src) fly(src, el, () => bump(el));
    else if (added.length) bump(el);
  }, [items]);

  return (
    <button ref={cart} type="button" data-cart="" onClick={onOpen} aria-label={`${gt('cart.see')}, ${label}`} className="relative grid size-[46px] shrink-0 place-items-center rounded-full border-0 bg-ink/10 p-0 text-ink">
      <svg width="27" height="27" viewBox="0 0 32 32" fill="none" aria-hidden="true" stroke="var(--color-ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 13h26l-3.200 13.200a2 2 0 0 1-2 1.800H8.200a2 2 0 0 1-2-1.800zM10 13l4-8M22 13l-4-8M12 18v5M16 18v5M20 18v5" />
      </svg>
      <span className="absolute -top-px -right-[3px] min-w-[22px] rounded-full bg-coriander px-[6px] py-[2px] text-center text-[12px] leading-[1.3] font-bold text-coriander-ink tabular-nums shadow-[0_0_0_3px_var(--color-bar)]">{items.length}</span>
    </button>
  );
}

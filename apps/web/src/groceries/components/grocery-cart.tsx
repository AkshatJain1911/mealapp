'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { GroceryItem } from '../types';
import { GroceryIcon } from './grocery-icon';

/** Items in one layer of the heap, middle first, so the heap keeps its shape as it grows. */
const COLUMNS = [5, 4, 6, 3, 7, 2, 8, 1, 9, 0, 10];
const LAYER = COLUMNS.length;
const ITEM = 32;
/** How far the heap may rise, however many items are in it. */
const HEAP = 38;
const FLY_MS = 620;

const hash = (id: string) => [...id].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 997, 7);
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Where the i-th of n items lies: across (0 to 1), and up from the floor of the basket in px. */
function slot(i: number, n: number) {
  const layer = Math.floor(i / LAYER);
  const layers = Math.ceil(n / LAYER);
  return { across: COLUMNS[i % LAYER]! / (LAYER - 1), up: layer * Math.min(13, HEAP / Math.max(1, layers - 1)) };
}

/** What a tapped item is drawn from: its photo in the list, or its "Run out of anything?" button. */
function sourceOf(id: string): HTMLElement | null {
  const el = document.querySelector<HTMLElement>(`[data-cart-src="${CSS.escape(id)}"]`);
  const r = el?.getBoundingClientRect();
  return r && r.width > 0 && r.bottom > 0 && r.top < window.innerHeight ? el : null;
}

/** Throws a copy of `node` along an arc, from one box to the other, then removes it. */
function fly(node: Element, from: DOMRect, to: DOMRect, done?: () => void) {
  const layer = document.createElement('div');
  const item = node.cloneNode(true) as HTMLElement;
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  layer.setAttribute('aria-hidden', 'true');
  layer.className = 'pointer-events-none fixed z-40';
  // The page is pinned with a transform, so `fixed` is measured from it, not from the window.
  const host = document.querySelector('[data-cart-host]') ?? document.body;
  const h = host.getBoundingClientRect();
  Object.assign(layer.style, { left: `${from.left + from.width / 2 - ITEM / 2 - h.left}px`, top: `${from.top + from.height / 2 - ITEM / 2 - h.top}px` });
  item.getAnimations().forEach((a) => a.cancel());
  item.className = 'block';
  Object.assign(item.style, { opacity: '1' });
  layer.append(item);
  host.append(layer);

  const lift = Math.min(0, dy) - 54;
  const a = from.width > ITEM * 1.8 ? 1 : from.width / ITEM;
  const b = to.width > ITEM * 1.8 ? 1 : to.width / ITEM;
  layer.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dx}px)` }], { duration: FLY_MS, easing: 'cubic-bezier(0.4, 0, 0.7, 1)', fill: 'both' });
  // Up and over, then it falls: the two halves ease like a thrown thing.
  const move = item.animate(
    [
      { transform: `translateY(0) scale(${a}) rotate(0deg)`, easing: 'cubic-bezier(0.2, 0.7, 0.5, 1)' },
      { transform: `translateY(${lift}px) scale(1.55) rotate(-14deg)`, offset: 0.36, easing: 'cubic-bezier(0.55, 0, 0.9, 0.6)' },
      { transform: `translateY(${dy}px) scale(${b}) rotate(10deg)` },
    ],
    { duration: FLY_MS, fill: 'both' },
  );
  const end = () => {
    layer.remove();
    done?.();
  };
  move.finished.then(end, end);
}

/**
 * The cart standing on the bar at the bottom. It holds the photo of everything that will be ordered:
 * a ticked item is thrown in from the list, an unticked one goes back to its row. Several at once
 * (opening the page, handing the vegetables to the sabziwala) just drop in or disappear.
 */
export function GroceryCart({ items, label }: { items: readonly GroceryItem[]; label: string }) {
  // The order things went in, so the newest lies on top and the rest stay where they are.
  const [order, setOrder] = useState<readonly string[]>(() => items.map((i) => i.id));
  const [opening, setOpening] = useState(true);
  const byId = new Map(items.map((i) => [i.id, i]));
  let ids = order;
  if (order.length !== items.length || order.some((id) => !byId.has(id))) {
    const had = new Set(order);
    ids = [...order.filter((id) => byId.has(id)), ...items.filter((i) => !had.has(i.id)).map((i) => i.id)];
    setOrder(ids);
  }

  const cart = useRef<HTMLDivElement>(null);
  const heap = useRef<HTMLDivElement>(null);
  const badge = useRef<HTMLSpanElement>(null);
  const nodes = useRef(new Map<string, HTMLElement>());
  /** The items on screen after the last change, and where each lay. */
  const before = useRef<Map<string, { node: HTMLElement; box: DOMRect }> | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setOpening(false), 1500);
    return () => clearTimeout(t);
  }, []);

  const key = ids.join(',');
  useLayoutEffect(() => {
    const was = before.current;
    const now = new Map<string, { node: HTMLElement; box: DOMRect }>();
    // Worked out, not measured: an item may still be dropping or settling.
    const floor = heap.current!.getBoundingClientRect();
    key.split(',').forEach((id, i, all) => {
      const node = nodes.current.get(id);
      const at = slot(i, all.length);
      if (node) now.set(id, { node, box: new DOMRect(floor.left + (floor.width - ITEM) * at.across, floor.bottom - ITEM - at.up, ITEM, ITEM) });
    });
    before.current = now;
    if (!was || still()) return;

    const bump = () => {
      cart.current?.animate(
        [{ transform: 'none' }, { transform: 'translateY(3px) scale(1.012, 0.95)' }, { transform: 'translateY(-2px) scale(0.996, 1.02)' }, { transform: 'none' }],
        { duration: 340, easing: 'ease-out' },
      );
      badge.current?.animate([{ transform: 'none' }, { transform: 'scale(1.3)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
    };

    const added = [...now.keys()].filter((id) => !was.has(id));
    const gone = [...was.keys()].filter((id) => !now.has(id));
    if (added.length === 1) {
      const { node, box } = now.get(added[0]!)!;
      const from = sourceOf(added[0]!)?.getBoundingClientRect();
      if (from) {
        // Hidden until the thrown copy lands on it.
        const hide = node.animate([{ opacity: 0 }, { opacity: 0 }], { duration: FLY_MS + 400 });
        fly(node, from, box, () => {
          hide.cancel();
          bump();
        });
      } else bump();
    } else if (added.length) {
      added.forEach((id, i) =>
        now.get(id)!.node.animate(
          [{ transform: 'translateY(-70px)', opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: 'none', opacity: 1 }],
          { duration: 380, delay: i * 30, easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)', fill: 'backwards' },
        ),
      );
      bump();
    }
    if (gone.length === 1) {
      const { node, box } = was.get(gone[0]!)!;
      const to = sourceOf(gone[0]!)?.getBoundingClientRect();
      if (to) fly(node, box, to);
    }
    if (gone.length) bump();
  }, [key]);

  return (
    <div role="img" aria-label={label} className="pointer-events-none relative z-10 -mb-px h-[92px] shrink-0 px-5 [@media(max-height:640px)]:h-[62px]">
      <div aria-hidden="true" className="absolute inset-x-0 -top-5 bottom-0 bg-[linear-gradient(transparent,var(--color-paper)_20px)]" />
      <div ref={cart} aria-hidden="true" className="absolute inset-x-5 bottom-0 h-[92px] origin-bottom [@media(max-height:640px)]:scale-[0.68]">
        <div ref={heap} className="absolute right-[52px] bottom-[17px] left-[18px] [container-type:inline-size]">
          {ids.map((id, i) => {
            const it = byId.get(id);
            if (!it) return null;
            const at = slot(i, ids.length);
            return (
              <div
                key={id}
                className="cart-lie absolute bottom-0 left-0"
                style={{ transform: `translate(calc((100cqw - ${ITEM}px) * ${at.across}), ${-at.up}px) rotate(${(hash(id) % 31) - 15}deg)` }}
              >
                <div
                  ref={(el) => {
                    if (el) nodes.current.set(id, el);
                    else nodes.current.delete(id);
                  }}
                  className={opening ? 'cart-rain' : undefined}
                  style={{ '--i': i } as CSSProperties}
                >
                  <GroceryIcon id={it.id} icon={it.icon} tint={it.tint} size={ITEM} radius={11} style={{ boxShadow: '0 0 0 1.5px var(--color-paper)' }} />
                </div>
              </div>
            );
          })}
        </div>
        {/* In front of the food: rim, wires, handle and wheels. */}
        <Basket />
        <span ref={badge} className="absolute top-[36px] right-0 flex h-[30px] min-w-[38px] items-center justify-center rounded-full bg-ink px-[9px] text-[15px] font-extrabold tabular-nums text-paper">
          {ids.length}
        </span>
      </div>
    </div>
  );
}

function Basket() {
  return (
    <>
      <div className="absolute right-[44px] bottom-[13px] left-[8px] h-[34px]">
        <svg viewBox="0 0 280 34" preserveAspectRatio="none" fill="none" className="absolute inset-0 size-full overflow-visible" stroke="var(--color-ink)" strokeLinecap="round" strokeLinejoin="round">
          <path d="M0 0H280L268 34H14Z" fill="var(--color-paper)" fillOpacity="0.28" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
          <path d="M5 11.500H276M10 23H272M35 0L45 34M70 0L77 34M105 0L109 34M140 0V34M175 0L173 34M210 0L205 34M245 0L237 34" strokeOpacity="0.5" strokeWidth="1.3" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      {/* Handle, at the right. */}
      <svg width="46" height="60" viewBox="0 0 46 60" fill="none" className="absolute right-[2px] bottom-[13px]" stroke="var(--color-ink)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 26 14 5H30" />
        <path d="M22 5H36" strokeWidth="5" />
      </svg>
      <span className="absolute bottom-0 left-[16%] size-[12px] rounded-full border-[3px] border-solid border-ink bg-paper" />
      <span className="absolute right-[26%] bottom-0 size-[12px] rounded-full border-[3px] border-solid border-ink bg-paper" />
    </>
  );
}

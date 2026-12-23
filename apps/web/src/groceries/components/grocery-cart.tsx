'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { GroceryItem } from '../types';
import { GROCERY_PHOTOS } from '../grocery-photos';
import { BasketFront } from './basket';
import { GroceryIcon } from './grocery-icon';

const ITEM = 52;
const RIM = 28;
/** How far an item in the front row stands above the rim, and how much higher the back row is. */
const PEEK = 34;
const BACK = 19;
/** Places in the heap, middle first: a front row, then a back row between them. More items than places lie on top of each other. */
const FRONT = [3, 4, 2, 5, 1, 6, 0, 7];
const REAR = [3, 4, 2, 5, 1, 6, 0];
const PLACES = FRONT.length + REAR.length;
const FLY_MS = 620;

interface Lying {
  id: string;
  /** Its place in the heap. Kept for as long as it's in the basket, so nothing else moves. */
  at: number;
}

const hash = (id: string) => [...id].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 997, 7);
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Across (0 to 1), and px above the rim. */
function placeOf(at: number) {
  const front = at < FRONT.length;
  return front ? { front, across: FRONT[at]! / 7, up: PEEK } : { front, across: (REAR[at - FRONT.length]! + 0.5) / 7, up: PEEK + BACK };
}

/** The emptiest place; one tapped in by hand goes to the front row once that is full, where it can be seen. */
function free(lying: readonly Lying[], byHand: boolean): number {
  const n = Array.from({ length: PLACES }, () => 0);
  for (const x of lying) n[x.at]!++;
  const from = byHand && !n.includes(0) ? n.slice(0, FRONT.length) : n;
  return from.indexOf(Math.min(...from));
}

function put(lying: readonly Lying[], items: readonly GroceryItem[]): readonly Lying[] {
  const want = new Set(items.map((i) => i.id));
  const next = lying.filter((x) => want.has(x.id));
  const had = new Set(next.map((x) => x.id));
  // Drawn packets go in first, so the real photos end up on top.
  const fresh = items.filter((i) => !had.has(i.id)).sort((a, b) => Number(a.id in GROCERY_PHOTOS) - Number(b.id in GROCERY_PHOTOS));
  if (!fresh.length && next.length === lying.length) return lying;
  for (const i of fresh) next.push({ id: i.id, at: free(next, fresh.length === 1) });
  return next;
}

/** What a tapped item is drawn from: its photo in the list, or its "Run out of anything?" button. */
function sourceOf(id: string): HTMLElement | null {
  const el = document.querySelector<HTMLElement>(`[data-cart-src="${CSS.escape(id)}"]`);
  const r = el?.getBoundingClientRect();
  return r && r.width > 0 && r.bottom > 0 && r.top < window.innerHeight ? el : null;
}

const centre = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

/** Throws a copy of `node` along an arc, from one box to the other, then removes it. */
function fly(node: Element, from: DOMRect, to: DOMRect, done?: () => void) {
  // The page is pinned with a transform, so `fixed` is measured from it, not from the window.
  const host = document.querySelector('[data-cart-host]') ?? document.body;
  const h = host.getBoundingClientRect();
  const a = centre(from);
  const b = centre(to);
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.className = 'pointer-events-none fixed z-40';
  Object.assign(layer.style, { left: `${a.x - ITEM / 2 - h.left}px`, top: `${a.y - ITEM / 2 - h.top}px` });
  const item = node.cloneNode(true) as HTMLElement;
  item.className = 'block';
  layer.append(item);
  host.append(layer);

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lift = Math.min(0, dy) - 58;
  layer.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dx}px)` }], { duration: FLY_MS, easing: 'cubic-bezier(0.4, 0, 0.7, 1)', fill: 'both' });
  // Up and over, then it falls: the two halves ease like a thrown thing.
  const move = item.animate(
    [
      { transform: 'translateY(0) scale(0.9) rotate(0deg)', easing: 'cubic-bezier(0.2, 0.7, 0.5, 1)' },
      { transform: `translateY(${lift}px) scale(1.25) rotate(-14deg)`, offset: 0.36, easing: 'cubic-bezier(0.55, 0, 0.9, 0.6)' },
      { transform: `translateY(${dy}px) scale(1) rotate(8deg)` },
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
 * The basket at the bottom of the list, holding the photo of everything that will be ordered: a ticked
 * item is thrown in from the list, an unticked one goes back to its row. Several at once (opening the
 * page, handing the vegetables to the sabziwala) just drop in or disappear. `children` is the panel
 * with the total and the order button, which sits on the front of the basket.
 */
export function GroceryCart({ items, label, children }: { items: readonly GroceryItem[]; label: string; children: ReactNode }) {
  const [saved, setLying] = useState<readonly Lying[]>(() => put([], items));
  const [opening, setOpening] = useState(true);
  const byId = new Map(items.map((i) => [i.id, i]));
  const lying = put(saved, items);
  if (lying !== saved) setLying(lying);

  const basket = useRef<HTMLDivElement>(null);
  const heap = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<string, HTMLElement>());
  /** What was in the basket after the last change. */
  const before = useRef<Map<string, { node: HTMLElement; at: number }> | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setOpening(false), 1500);
    return () => clearTimeout(t);
  }, []);

  useLayoutEffect(() => {
    const was = before.current;
    const now = new Map<string, { node: HTMLElement; at: number }>();
    for (const x of lying) {
      const node = nodes.current.get(x.id);
      if (node) now.set(x.id, { node, at: x.at });
    }
    before.current = now;
    if (!was || still()) return;

    // Worked out, not measured: an item may still be dropping.
    const boxOf = (at: number) => {
      const r = heap.current!.getBoundingClientRect();
      const p = placeOf(at);
      return new DOMRect(r.left + (r.width - ITEM) * p.across, r.bottom - p.up, ITEM, ITEM);
    };
    const bump = () =>
      basket.current?.animate(
        [{ transform: 'none' }, { transform: 'translateY(5px) scale(1.012, 0.985)' }, { transform: 'translateY(-2px)' }, { transform: 'none' }],
        { duration: 340, easing: 'ease-out' },
      );
    const drop = (node: HTMLElement, from: number, delay = 0) =>
      node.animate([{ transform: `translateY(${from}px)`, opacity: from < -30 ? 0 : 1 }, { opacity: 1, offset: 0.4 }, { transform: 'translateY(5px)', offset: 0.75 }, { transform: 'none', opacity: 1 }], { duration: from < -30 ? 400 : 260, delay, easing: 'ease-in', fill: 'backwards' });

    const added = [...now.keys()].filter((id) => !was.has(id));
    const gone = [...was.keys()].filter((id) => !now.has(id));
    if (added.length === 1) {
      const { node, at } = now.get(added[0]!)!;
      const from = sourceOf(added[0]!)?.getBoundingClientRect();
      if (from) {
        // Hidden until the thrown copy arrives just above its place; then it sinks in behind the rim.
        const hide = node.animate([{ opacity: 0 }, { opacity: 0 }], { duration: FLY_MS + 400 });
        const to = boxOf(at);
        to.y -= 20;
        fly(node, from, to, () => {
          hide.cancel();
          drop(node, -20);
          bump();
        });
      } else bump();
    } else if (added.length) {
      added.forEach((id, i) => drop(now.get(id)!.node, -80, i * 30));
      bump();
    }
    if (gone.length === 1) {
      const { node, at } = was.get(gone[0]!)!;
      const to = sourceOf(gone[0]!)?.getBoundingClientRect();
      if (to) fly(node, boxOf(at), to);
    }
    if (gone.length) bump();
  }, [lying]);

  const row = (front: boolean) =>
    lying.map((x, i) => {
      const it = byId.get(x.id);
      const p = placeOf(x.at);
      if (!it || p.front !== front) return null;
      return (
        <div
          key={x.id}
          className="absolute top-full left-0"
          style={{ left: `calc((100% - ${ITEM}px) * ${p.across})`, transform: `translateY(${-p.up}px) rotate(${(hash(x.id) % 25) - 12}deg)` }}
        >
          <div
            ref={(el) => {
              if (el) nodes.current.set(x.id, el);
              else nodes.current.delete(x.id);
            }}
            className={opening ? 'cart-rain' : undefined}
            style={{ '--i': i } as CSSProperties}
          >
            <GroceryIcon id={it.id} icon={it.icon} tint={it.tint} size={ITEM} radius={18} style={{ boxShadow: '0 0 0 2px var(--color-paper)', '--tile': '#3A3A34' } as CSSProperties} />
          </div>
        </div>
      );
    });

  return (
    <div className="relative z-10 shrink-0 px-[14px]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-5 bottom-0 bg-[linear-gradient(transparent,var(--color-paper)_44px)]" />
      <div ref={basket} className="relative origin-bottom">
        <div ref={heap} role="img" aria-label={label} className="pointer-events-none relative mx-[14px] h-[58px] [@media(max-height:640px)]:h-[44px]">
          {row(false)}
          {row(true)}
        </div>
        <div className="relative">
          <div aria-hidden="true">
            <BasketFront label={label} rim={RIM} />
          </div>
          <div className="relative pt-[68px] [@media(max-height:640px)]:pt-[40px]">{children}</div>
        </div>
      </div>
    </div>
  );
}

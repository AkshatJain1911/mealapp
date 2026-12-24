'use client';

import { useState } from 'react';
import { gt, items as plural } from '@/i18n/groceries';
import { Sheet } from '@/plan/components/sheet';
import { readyRows, storeSum, type Picks, type RowModel } from '../compare';
import { INSTAMART_URL } from '../store/instamart';
import type { CartRun } from '../state';
import type { StoreQuote } from '../store/types';
import type { GroceryItem } from '../types';
import { CartLines } from './cart-lines';
import { CartScene } from './cart-scene';
import { Money } from './money';

/**
 * Filling the chosen app's cart: each item falls into it as the store confirms it, then what went in.
 * With no `quote` the app won't take the list: the same cart is filled here, and the list is copied for the app.
 * Cancel stops the filling. Payment always happens in the app itself: this never shows an order as placed.
 */
export function CartSheet({ run, byId, quote, shop, notSold, picks, rowOf, onCancel, onPay }: {
  run: CartRun;
  byId: ReadonlyMap<string, GroceryItem>;
  quote: StoreQuote | null;
  shop: string;
  notSold: readonly GroceryItem[];
  picks: Picks;
  rowOf: (i: GroceryItem) => RowModel;
  onCancel: () => void;
  onPay: () => void;
}) {
  // The words follow what has landed, not what the store has answered: the cart fills a moment behind it.
  const [landed, setLanded] = useState(0);
  const [full, setFull] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [listed, setListed] = useState(false);
  const list = run.items.map((id) => byId.get(id)).filter((x): x is GroceryItem => !!x);
  const total = list.length;
  const failed = run.phase === 'failed';
  const ready = run.phase === 'ready' && full;
  const ranOut = new Set(run.ranOut);
  /** A live app takes the whole list at once, so nothing falls until it answers. Then it can't be called off. */
  const live = quote?.lines !== undefined;
  const ours = quote === null;
  const waiting = live && run.phase === 'filling' && run.added.length === 0;
  const added = list.filter((i) => run.added.includes(i.id));
  const inside = run.added.slice(0, landed).map((id) => byId.get(id)).filter((x): x is GroceryItem => !!x);
  const latest = inside.at(-1);
  const someLeftOut = notSold.length > 0 || ranOut.size > 0;
  const title = gt(ours ? (ready ? 'cart.ours_ready' : 'cart.ours_filling') : ready ? 'cart.ready' : failed ? 'cart.failed' : 'cart.filling', { store: shop });
  const note = ready
    ? ours ? gt('cart.ours_check', { store: shop }) : gt('cart.check', { lead: gt(someLeftOut ? 'cart.some_in' : 'cart.all_in'), store: shop })
    : failed ? gt(run.otherAddress ? 'cart.other_address' : 'cart.failed_body', { store: shop })
      : waiting ? gt('cart.sending', { items: plural(total) }) : gt('cart.progress', { n: landed, items: plural(total) });

  return (
    <Sheet
      label={title}
      onClose={onCancel}
      className="flex h-[min(800px,calc(100%-14px))] flex-col overflow-hidden rounded-t-[34px] bg-[#141511] text-ink"
      style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}
    >
      {(grab) => (
        <>
          <div {...grab} className="relative z-10 shrink-0 px-6 pt-6">
            <h2 aria-live="polite" className="m-0 text-[25px] leading-[1.12] font-semibold tracking-[-1px]">{title}</h2>
            <p className="mt-[6px] mb-0 text-[14px] leading-[1.45] text-soft tabular-nums">{note}</p>
          </div>

          <div className="relative flex min-h-0 flex-1 flex-col">
            <CartScene items={list} added={run.added} finished={run.phase !== 'filling'} cheer={run.phase === 'ready'} leaving={leaving} onLand={setLanded} onFull={() => setFull(true)} onGone={onPay} />
            {!ready && !failed && latest && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-3 text-center">
                <span key={latest.id} className="cart-name inline-block rounded-full bg-ink px-4 py-[7px] text-[14px] font-semibold text-paper">{latest.name}</span>
              </div>
            )}
            {ready && listed && !leaving && (
              <div className="cart-done gr-scroll absolute inset-0 overflow-y-auto overscroll-contain bg-[#141511] px-6">
                <CartLines rows={added.map(rowOf)} side={(r) => <span className="shrink-0 text-right text-[14px] font-semibold tabular-nums">{r.pack}</span>} />
              </div>
            )}
          </div>

          <div className="relative z-10 flex min-h-[214px] shrink-0 flex-col justify-end px-5 [@media(max-height:640px)]:min-h-[120px]">
            {!ready && !failed && (
              <>
                {!waiting && (
                  <div className="flex items-end justify-between px-1">
                    <span className="text-[44px] leading-none font-semibold tracking-[-2px] tabular-nums [@media(max-height:640px)]:text-[34px]">{live && quote ? <Money paise={storeSum(quote, inside, picks).goods} /> : `${landed}/${total}`}</span>
                    <span className="pb-1 text-[15px] font-semibold text-coriander tabular-nums">{total ? Math.round((landed / total) * 100) : 0}%</span>
                  </div>
                )}
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-ink/12">
                  {waiting
                    ? <div className="cart-wait h-2 rounded-full bg-coriander" />
                    : <div className="gr-bar h-2 rounded-full bg-coriander" style={{ transform: `scaleX(${total ? landed / total : 0})` }} />}
                </div>
                {live && !waiting ? <div className="mt-3 h-12" /> : <button type="button" onClick={onCancel} className="mt-3 h-12 border-0 bg-transparent text-[15px] font-semibold text-ink">{gt('cart.cancel')}</button>}
              </>
            )}
            {failed && <button type="button" onClick={onCancel} className="h-14 w-full rounded-full border-0 bg-ink text-[16px] font-semibold text-paper">{gt('cart.close')}</button>}
            {ready && (
              <div className="cart-done">
                <div className="px-1">
                  {(quote ? readyRows({ added, ranOut: list.filter((i) => ranOut.has(i.id)), notSold, quote, shop, result: run.result }) : [{ a: gt('cart.added'), b: plural(added.length) }]).map((r, n) => (
                    <div key={r.a} className={`flex items-center justify-between gap-4 text-[14px] ${n === 0 ? 'min-h-[44px] [&>span:last-child]:text-[25px] [&>span:last-child]:tracking-[-1px]' : 'min-h-[30px]'}`}>
                      {n === 0
                        ? <button type="button" aria-expanded={listed} onClick={() => setListed(!listed)} className="press-pop h-11 shrink-0 rounded-full border-0 bg-ink/12 px-4 text-[14px] font-semibold text-ink">{listed ? gt('cart.hide') : gt('cart.show')}</button>
                        : <span className="shrink-0 text-soft">{r.a}</span>}
                      <span className="text-right leading-[1.3] font-semibold tabular-nums">{r.b}</span>
                    </div>
                  ))}
                </div>
                {live || ours ? (
                  // A real link, so a phone with the app opens it there, on this very tap: opened any later, Safari blocks it.
                  <a href={INSTAMART_URL} target="_blank" rel="noopener noreferrer" onClick={onPay} className="press-pop mt-3 flex h-14 w-full items-center justify-center rounded-full bg-coriander text-[16px] font-semibold text-coriander-ink no-underline">
                    {gt(ours ? 'cart.open' : 'cart.pay', { store: shop })}
                  </a>
                ) : (
                  <button type="button" onClick={() => setLeaving(true)} disabled={leaving} className="press-pop mt-3 h-14 w-full rounded-full border-0 bg-coriander text-[16px] font-semibold text-coriander-ink">
                    {gt('cart.pay', { store: shop })}
                  </button>
                )}
                <p className="mt-[10px] mb-0 text-center text-[12.5px] text-muted">{gt(ours ? 'cart.ours_nothing' : 'cart.nothing')}</p>
              </div>
            )}
          </div>
        </>
      )}
    </Sheet>
  );
}

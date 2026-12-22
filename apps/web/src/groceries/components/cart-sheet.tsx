'use client';

import { gt, items as plural } from '@/i18n/groceries';
import { Sheet } from '@/plan/components/sheet';
import { readyRows, type Picks } from '../compare';
import type { CartRun } from '../state';
import type { StoreQuote } from '../store/types';
import type { GroceryItem } from '../types';
import { GroceryIcon } from './grocery-icon';

/**
 * Filling the chosen app's cart, item by item, then what went in. Cancel stops the filling. Payment
 * always happens in the app itself: this never shows an order as placed.
 */
export function CartSheet({ run, byId, quote, shop, notSold, picks, onCancel, onPay }: {
  run: CartRun;
  byId: ReadonlyMap<string, GroceryItem>;
  quote: StoreQuote;
  shop: string;
  notSold: readonly GroceryItem[];
  picks: Picks;
  onCancel: () => void;
  onPay: () => void;
}) {
  const list = run.items.map((id) => byId.get(id)).filter((x): x is GroceryItem => !!x);
  const total = list.length;
  const ready = run.phase === 'ready';
  const failed = run.phase === 'failed';
  const ranOut = new Set(run.ranOut);
  const added = list.filter((i) => run.added.includes(i.id));
  const someLeftOut = notSold.length > 0 || ranOut.size > 0;
  const title = gt(ready ? 'cart.ready' : failed ? 'cart.failed' : 'cart.filling', { store: shop });
  const note = ready
    ? gt('cart.check', { lead: gt(someLeftOut ? 'cart.some_in' : 'cart.all_in'), store: shop })
    : failed ? gt('cart.failed_body') : gt('cart.progress', { n: Math.min(run.added.length, total), items: plural(total) });

  return (
    <Sheet
      label={title}
      onClose={onCancel}
      className="gr-t rounded-t-[34px] px-5 pt-[26px]"
      style={{ background: ready ? '#B8E0A8' : '#EFEDE7', paddingBottom: 'calc(24px + env(safe-area-inset-bottom))' }}
    >
      {(grab) => (
        <>
          <div {...grab}>
            <h2 aria-live="polite" className="m-0 pr-5 text-[30px] leading-[1.1] font-extrabold tracking-[-1.2px]">{title}</h2>
            <p className="mt-2 mb-0 text-[15px] leading-[1.45] text-[#3F3F36]">{note}</p>
          </div>
          <div className="mt-5 flex h-[150px] flex-wrap content-start gap-[6px] overflow-hidden" aria-hidden="true">
            {list.slice(0, 21).map((i, n) => (
              <GroceryIcon
                key={i.id}
                icon={i.icon}
                size={44}
                radius={15}
                tint={i.tint}
                className="gr-t"
                style={{ opacity: ranOut.has(i.id) ? 0.2 : ready || n < run.done ? 1 : 0.2 }}
              />
            ))}
          </div>
          {!ready && !failed && (
            <>
              <div className="mt-5 h-3 overflow-hidden rounded-[6px] bg-[#DEDCD4]">
                <div className="gr-bar h-3 rounded-[6px] bg-[#14140F]" style={{ transform: `scaleX(${total ? Math.min(1, run.done / total) : 0})` }} />
              </div>
              <div className="mt-[14px] flex h-[58px] items-center justify-center">
                <button type="button" onClick={onCancel} className="h-12 border-0 bg-transparent px-6 text-[15px] font-bold text-[#14140F]">
                  {gt('cart.cancel')}
                </button>
              </div>
            </>
          )}
          {failed && (
            <button type="button" onClick={onCancel} className="mt-[14px] h-[62px] w-full rounded-[31px] border-0 bg-[#14140F] text-[17px] font-bold text-[#EFEDE7]">
              {gt('cart.close')}
            </button>
          )}
          {ready && (
            <>
              <div className="mt-[18px] rounded-[24px] bg-[rgba(255,255,255,0.62)] px-[18px] py-[6px]">
                {readyRows({ added, ranOut: list.filter((i) => ranOut.has(i.id)), notSold, quote, picks, shop }).map((r) => (
                  <div key={r.a} className="flex min-h-[42px] items-center justify-between gap-3 text-[15px]">
                    <span className="text-[#3F3F36]">{r.a}</span>
                    <span className="text-right font-bold">{r.b}</span>
                  </div>
                ))}
              </div>
              <button type="button" onClick={onPay} className="mt-[14px] h-[62px] w-full rounded-[31px] border-0 bg-[#14140F] text-[17px] font-bold text-[#EFEDE7]">
                {gt('cart.pay', { store: shop })}
              </button>
              <p className="mt-3 mb-0 text-center text-[13px] text-[#3F3F36]">{gt('cart.nothing')}</p>
            </>
          )}
        </>
      )}
    </Sheet>
  );
}

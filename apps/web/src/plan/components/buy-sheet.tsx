'use client';

import Link from 'next/link';
import { useState } from 'react';
import { GroceryIcon } from '@/groceries/components/grocery-icon';
import type { Spare } from '@/groceries/needs';
import { namesText } from '@/groceries/needs';
import type { GroceryItem } from '@/groceries/types';
import { useOffer, type Offer } from '@/groceries/use-offer';
import { formatPaise } from '@/i18n';
import { pt } from '@/i18n/plan';
import { notePush } from '@/nav/nav';
import { CloseButton, Sheet } from './sheet';

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/**
 * "For your new meals": after the main order, what changes to the week added. Tick or untick each
 * item ("Have it"), see the fees and the total on the cheapest app for these items, and order. The
 * first tap readies the cart ("Your Instamart cart is ready"), the second opens the app: the items
 * are then sent, not bought, and Home asks whether the order went through. Spare items are shown
 * apart: what won't keep, and what will.
 */
export function BuySheet({ items, spare, onSend, onClose }: {
  items: readonly GroceryItem[];
  spare: readonly Spare[];
  /** `ticked` go to the app; the rest the household has. Offer is null when nothing is ticked. */
  onSend: (ticked: readonly GroceryItem[], unticked: readonly GroceryItem[], offer: Offer | null) => void;
  onClose: () => void;
}) {
  const [off, setOff] = useState<Readonly<Record<string, true>>>({});
  const [ready, setReady] = useState(false);
  const ticked = items.filter((i) => !off[i.id]);
  const offer = useOffer(items, ticked, items.length > 0);
  const priced = offer && ticked.length ? offer : null;
  const store = offer?.name ?? 'Instamart';
  const n = ticked.length;

  const soon = spare.filter((x) => x.spoils);
  const keeps = spare.filter((x) => !x.spoils);
  const spareText = [
    soon.length ? pt(soon.length === 1 ? 'buy.spare.soon.one' : 'buy.spare.soon.other', { items: cap(namesText(soon)) }) : '',
    keeps.length ? pt('buy.spare.keeps', { items: cap(namesText(keeps)) }) : '',
  ].filter(Boolean).join(' ');
  const missing = priced?.missing.filter((m) => ticked.some((t) => t.id === m.id)) ?? [];

  const title = ready ? pt('buy.title.ready', { store }) : items.length ? pt('buy.title') : pt('buy.title.none');
  const fee = !n ? pt('buy.fee.none')
    : !priced ? pt('buy.checking')
      : pt('buy.fee.handling', { amount: formatPaise(priced.handling) }) + (priced.free ? pt('buy.fee.free') : pt('buy.fee.delivery', { amount: formatPaise(priced.delivery) }));
  const orderText = !n ? pt('buy.done') : ready ? pt('buy.open', { store }) : pt(n === 1 ? 'buy.order.one' : 'buy.order.other', { n, store });

  const flip = (id: string) => {
    setOff((o) => {
      const next = { ...o };
      if (next[id]) delete next[id];
      else next[id] = true;
      return next;
    });
    setReady(false);
  };

  const order = () => {
    if (n && !priced) return; // still checking prices
    if (n && !ready) {
      setReady(true);
      return;
    }
    onSend(ticked, items.filter((i) => off[i.id]), n ? priced : null);
  };

  return (
    <Sheet
      label={title}
      onClose={onClose}
      className={`flex flex-col rounded-t-[34px] px-4 pt-[22px] ${ready ? 'daylight' : ''}`}
      style={{ maxHeight: 'min(760px, calc(100% - 48px))', background: ready ? 'var(--color-go)' : 'var(--color-sheet)', paddingBottom: 'calc(22px + env(safe-area-inset-bottom))' }}
    >
      {(grab) => (
        <>
          <div {...grab} className="flex items-center gap-3 pl-[6px]">
            <h2 className="m-0 min-w-0 flex-1 basis-0 text-[26px] leading-[1.12] font-extrabold tracking-[-1px]">{title}</h2>
            <CloseButton onClose={onClose} />
          </div>
          <div className="wp-scroll mt-[14px] flex min-h-0 flex-col gap-[6px] overflow-y-auto overscroll-contain">
            {items.map((i) => {
              const on = !off[i.id];
              const price = offer?.prices[i.id];
              return (
                <button
                  key={i.id}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => flip(i.id)}
                  className="box-border flex min-h-[70px] w-full shrink-0 items-center gap-3 rounded-[24px] border-0 py-[9px] pr-[18px] pl-[14px] text-left font-bold text-ink"
                  style={{ background: on ? 'var(--color-card)' : 'var(--color-dim)' }}
                >
                  <span
                    aria-hidden="true"
                    className="box-border flex size-[26px] shrink-0 items-center justify-center rounded-[9px] border-2"
                    style={{ borderColor: on ? 'var(--color-ink)' : 'var(--color-off)', background: on ? 'var(--color-ink)' : 'transparent' }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" style={{ opacity: on ? 1 : 0 }}>
                      <path d="M4 12.5 9.5 18 20 6.5" stroke="var(--color-paper)" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <GroceryIcon id={i.id} icon={i.icon} size={46} radius={16} tint="var(--color-paper)" />
                  <span className="min-w-0 flex-1 basis-0">
                    <span className="block text-[16px] tracking-[-0.3px]">{i.name}</span>
                    <span className="mt-[2px] block text-[13px] leading-[1.3] font-medium text-muted">{pt('buy.why', { pack: i.pack_label, uses: i.forText || i.uses })}</span>
                  </span>
                  <span className="text-[15px]">{on ? (price !== undefined ? formatPaise(price) : '—') : pt('buy.have')}</span>
                </button>
              );
            })}
            {missing.length > 0 && (
              <div className="mt-1 shrink-0 rounded-[24px] bg-card px-[18px] py-[14px] text-[14px] leading-[1.45]">{pt('buy.missing', { store, items: namesText(missing) })}</div>
            )}
            {spareText && <div className="mt-1 shrink-0 rounded-[24px] bg-note px-[18px] py-[14px] text-[14px] leading-[1.45] text-note-ink">{spareText}</div>}
          </div>
          {items.length > 0 && (
            <>
              <div className="mx-[6px] mt-[14px] flex items-center justify-between text-[14px] text-soft">
                <span>{fee}</span>
                <b className="text-[17px] text-ink">{n ? (priced ? formatPaise(priced.total) : '₹—') : formatPaise(0)}</b>
              </div>
              <button
                type="button"
                onClick={order}
                aria-disabled={n > 0 && !priced}
                className="mt-[10px] h-[60px] shrink-0 rounded-[30px] border-0 text-[17px] font-bold text-cta-ink"
                style={{ background: n > 0 && !priced ? 'var(--color-off)' : ready ? 'var(--color-ink)' : 'var(--color-cta)', color: ready ? 'var(--color-paper)' : undefined }}
              >
                {orderText}
              </button>
            </>
          )}
          <Link
            href="/groceries"
            onClick={() => notePush('/groceries')}
            className="mt-1 flex h-12 shrink-0 items-center justify-center text-[15px] font-bold text-ink no-underline"
          >
            {pt('buy.full')}
          </Link>
        </>
      )}
    </Sheet>
  );
}

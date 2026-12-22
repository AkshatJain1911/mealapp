'use client';

import { useRef, type KeyboardEvent } from 'react';
import { gt } from '@/i18n/groceries';
import type { CardModel } from '../compare';
import type { StoreId } from '../store/types';
import { Money } from './money';

/**
 * The app cards: a radio group, stuck to the top while the list scrolls. Works with one, two or three
 * apps. A card that couldn't be checked retries when tapped. Arrow keys move between cards.
 */
export function StorePicker({ cards, onPick, onRetry }: {
  cards: readonly CardModel[];
  onPick: (id: StoreId) => void;
  onRetry: (id: StoreId) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const press = (c: CardModel) => (c.status === 'error' ? onRetry(c.id) : onPick(c.id));

  const onKeyDown = (e: KeyboardEvent, k: number) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (k + d + cards.length) % cards.length;
    refs.current[n]?.focus();
    if (cards[n]!.status !== 'error') onPick(cards[n]!.id);
  };

  return (
    <div
      role="radiogroup"
      aria-label={gt('stores.label')}
      className="sticky top-0 z-[2] grid gap-[7px] bg-[#EFEDE7] px-5 pt-[14px] pb-3"
      style={{ gridTemplateColumns: `repeat(${cards.length}, minmax(0, 1fr))` }}
    >
      {cards.map((c, k) => (
        <button
          key={c.id}
          ref={(el) => { refs.current[k] = el; }}
          type="button"
          role="radio"
          aria-checked={c.on}
          aria-label={c.status === 'error' ? gt('card.retry', { store: c.name }) : undefined}
          tabIndex={c.on ? 0 : -1}
          onClick={() => press(c)}
          onKeyDown={(e) => onKeyDown(e, k)}
          className="gr-t flex h-[104px] flex-col justify-between rounded-[24px] border-0 pt-3 pr-[6px] pb-[10px] pl-[13px] text-left"
          style={{ background: c.bg, color: c.fg }}
        >
          <span className="block text-[14px] font-bold">{c.name}</span>
          <span className="block">
            <span className="block text-[21px] leading-[1.15] font-extrabold tracking-[-0.8px]" style={{ opacity: c.total === null ? 0.35 : 1 }}>
              {c.total === null ? '₹—' : <Money paise={c.total} />}
            </span>
            <span
              className="gr-t mt-1 inline-block rounded-[10px] text-[12px] leading-[1.3] font-bold"
              style={{ padding: c.pad, background: c.tagBg, color: c.tagFg }}
            >
              {c.tag}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}

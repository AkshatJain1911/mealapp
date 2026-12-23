'use client';

import { useRef, type KeyboardEvent } from 'react';
import { gt } from '@/i18n/groceries';
import type { CardModel } from '../compare';
import type { StoreId } from '../store/types';

const STORE_COLORS: Readonly<Record<StoreId, string>> = { blinkit: '#F8CB46', swiggy: '#FF6A2B', zepto: '#8B4DF0' };

/**
 * The app cards: a radio group, stuck to the top while the list scrolls. Works with one, two or three
 * apps. A card that couldn't be checked retries when tapped. Arrow keys move between cards. An app that
 * can't be had yet is an empty card that does nothing.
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
    let n = k;
    do n = (n + d + cards.length) % cards.length; while (cards[n]!.status === 'soon' && n !== k);
    refs.current[n]?.focus();
    if (cards[n]!.status !== 'error') onPick(cards[n]!.id);
  };

  return (
    <div
      role="radiogroup"
      aria-label={gt('stores.label')}
      className="store-bar sticky top-0 z-[2] grid gap-[7px] px-5 pt-[14px] pb-3"
      style={{ gridTemplateColumns: `repeat(${cards.length}, minmax(0, 1fr))` }}
    >
      {cards.map((c, k) => (
        <button
          key={c.id}
          ref={(el) => { refs.current[k] = el; }}
          type="button"
          role="radio"
          aria-checked={c.on}
          disabled={c.status === 'soon'}
          aria-label={c.status === 'error' ? gt('card.retry', { store: c.name }) : undefined}
          tabIndex={c.on ? 0 : -1}
          onClick={() => press(c)}
          onKeyDown={(e) => onKeyDown(e, k)}
          className={`relative flex h-[84px] flex-col justify-between overflow-hidden rounded-[24px] border-0 pt-[15px] pr-[6px] pb-[10px] pl-[13px] text-left transition-transform duration-300 ease-[cubic-bezier(0.2,1.4,0.4,1)] motion-reduce:transition-none ${c.on ? 'daylight bg-white' : 'glass scale-[0.96] text-ink'} ${c.status === 'soon' ? 'opacity-55' : ''}`}
        >
          {/* The store's own colour along the top, as on its bill in the intro. */}
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[5px]" style={{ background: STORE_COLORS[c.id] }} />
          <span className="block text-[14px] font-bold">
            {c.name}
            {c.price && <span className="mt-px block text-[16px] leading-[1.15] font-extrabold tracking-[-0.4px] tabular-nums">{c.price}</span>}
          </span>
          <span className="block">
            <span
              className="gr-t inline-block rounded-[10px] text-[12px] leading-[1.3] font-bold"
              style={c.cheap ? { marginLeft: -2, padding: '2px 8px', background: 'var(--color-go)', color: 'var(--color-dark)' } : { padding: '2px 0', color: c.status === 'error' ? 'var(--color-bad)' : 'var(--color-muted)' }}
            >
              {c.tag}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}

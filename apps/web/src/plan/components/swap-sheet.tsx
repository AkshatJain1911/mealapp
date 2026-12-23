'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { pt, type PlanKey } from '@/i18n/plan';
import { planSource as src } from '../source';
import type { PlanState, SwapSlot } from '../types';
import { formatPaise } from '@/i18n';
import { buyMeta, filterAlternatives, formatDelta, optionMeta, swapHeader, visibleFilters, type BuyNeeds, type Filter } from '../view';
import { MiniPlate } from './mini-plate';
import { CloseButton, Sheet } from './sheet';

const FILTER_LABEL: Record<Filter, PlanKey> = {
  all: 'swap.filter.all', quick: 'swap.filter.quick', light: 'swap.filter.light', protein: 'swap.filter.protein', cheap: 'swap.filter.cheap',
};

/**
 * Alternatives for one dish, with filters, search, "not cooking" and "never suggest". `short` is true
 * when the visible screen is short (an on-screen keyboard is up): while searching, the sheet then
 * takes the full height and hides its two action buttons, so results stay visible above the keyboard.
 */
export function SwapSheet({ plan, day, slot, filter, query, short, mine, buyFor, onFilter, onQuery, onPick, onSkip, onNever, onRecipe, onClose }: {
  plan: PlanState;
  day: number;
  slot: SwapSlot;
  filter: Filter;
  query: string;
  short: boolean;
  /** The household's own recipe for the current dish is on. */
  mine: boolean;
  /** After buying: what each alternative would add to the shopping. Null before ordering. */
  buyFor: ((dishIds: readonly string[]) => BuyNeeds) | null;
  onFilter: (f: Filter) => void;
  onQuery: (q: string) => void;
  onPick: (dishId: string) => void;
  onSkip: () => void;
  onNever: () => void;
  onRecipe: () => void;
  onClose: () => void;
}) {
  const alts = useMemo(() => src.getAlternatives(plan, day, slot), [plan, day, slot]);
  const current = src.currentDish(plan, day, slot);
  const buy = useMemo(() => (buyFor ? buyFor(alts.map((a) => a.dish.id)) : null), [buyFor, alts]);
  const header = swapHeader(plan, day, slot, !!buy);
  const list = useRef<HTMLDivElement>(null);
  const blurTimer = useRef(0);
  const [searching, setSearching] = useState(false);
  const compact = searching && short;

  useEffect(() => () => clearTimeout(blurTimer.current), []);
  useEffect(() => {
    if (list.current) list.current.scrollTop = 0;
  }, [query, filter]);

  if (!current || !header) return null;
  const filters = visibleFilters(alts, current, filter, buy);
  const options = filterAlternatives(alts, current, filter, query, buy);

  return (
    <Sheet
      label={header.title}
      onClose={onClose}
      className="flex flex-col rounded-t-[34px] bg-sheet pt-[22px]"
      style={{ height: compact ? 'calc(100% - 8px)' : 'min(690px, calc(100% - 48px))' }}
    >
      {(grab) => (
        <>
          <div {...grab} className="flex items-start gap-3 pr-4 pl-[22px]">
            <div className="min-w-0 flex-1 basis-0">
              <h2 className="m-0 text-[25px] leading-[1.15] font-extrabold tracking-[-0.9px]">{header.title}</h2>
              <p className="mt-[5px] mb-0 text-[14px] leading-[1.4] text-muted">{header.note}</p>
              {!compact && (
                <button
                  type="button"
                  onClick={onRecipe}
                  onPointerDown={(e) => e.stopPropagation()}
                  className="mt-[10px] flex h-11 items-center gap-2 rounded-[22px] border-0 px-4 text-[14px] font-bold"
                  style={{ color: mine ? 'var(--color-cta-ink)' : 'var(--color-ink)', background: mine ? 'var(--color-cta)' : 'var(--color-card)' }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" /><path d="M9 9h6M9 13h6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
                  {pt(mine ? 'swap.my_recipe' : 'swap.recipe', { dish: current.name })}
                </button>
              )}
            </div>
            <CloseButton onClose={onClose} />
          </div>

          <div role="group" aria-label={pt('swap.filters')} className="wp-scroll flex shrink-0 gap-[7px] overflow-x-auto px-[22px] pt-4 pb-3">
            {filters.map((f) => {
              const on = f === filter;
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onFilter(f)}
                  className="h-11 shrink-0 rounded-[22px] border-0 px-4 text-[14px] font-bold"
                  style={{ background: on ? 'var(--color-cta)' : 'var(--color-card)', color: on ? 'var(--color-paper)' : 'var(--color-ink)' }}
                >
                  {pt(f === 'cheap' && buy ? 'swap.filter.nothing' : FILTER_LABEL[f])}
                </button>
              );
            })}
          </div>

          <div ref={list} className="wp-scroll min-h-0 flex-1 basis-0 overflow-y-auto overscroll-contain px-4">
            <div className="flex flex-col gap-[7px] pb-3">
              {options.map((o) => (
                <button
                  key={o.dish.id}
                  type="button"
                  onClick={() => onPick(o.dish.id)}
                  className="box-border flex min-h-[76px] w-full items-center gap-[13px] rounded-[24px] border-0 bg-card py-[9px] pr-4 pl-[10px] text-left text-ink"
                >
                  <MiniPlate dish={o.dish} size={56} />
                  <span className="min-w-0 flex-1 basis-0">
                    <span className="block text-[17px] leading-[1.25] font-bold tracking-[-0.4px]">{o.dish.name}</span>
                    <span className="mt-[2px] block text-[13px] text-muted">{buy ? buyMeta(o.dish, buy.get(o.dish.id)) : optionMeta(o.dish)}</span>
                  </span>
                  {buy ? (
                    (buy.get(o.dish.id)?.items.length ?? 0) > 0 && (
                      <span className="shrink-0 text-[14px] font-bold text-muted">{pt('swap.buy', { amount: formatPaise(buy.get(o.dish.id)!.cost_paise) })}</span>
                    )
                  ) : (
                    <span className="shrink-0 text-[14px] font-bold" style={{ color: o.delta_paise < 0 ? 'var(--color-cta)' : 'var(--color-muted)' }}>
                      {formatDelta(o.delta_paise)}
                    </span>
                  )}
                </button>
              ))}
              {options.length === 0 && <p className="mx-[6px] my-5 text-[15px] leading-[1.5] text-muted">{pt('swap.empty')}</p>}
            </div>
          </div>

          <div className="shrink-0 rounded-t-[28px] bg-card px-4 pt-3" style={{ paddingBottom: 'calc(20px + env(safe-area-inset-bottom))' }}>
            <label htmlFor="wp-q" className="sr-only">{pt('swap.search')}</label>
            <input
              id="wp-q"
              type="search"
              placeholder={pt('swap.search.placeholder')}
              value={query}
              onChange={(e) => onQuery(e.target.value)}
              onFocus={() => { clearTimeout(blurTimer.current); setSearching(true); }}
              // Late, so a tap on a result lands before the layout changes back.
              onBlur={() => { blurTimer.current = window.setTimeout(() => setSearching(false), 250); }}
              onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="box-border h-[50px] w-full rounded-[25px] border-0 bg-sheet px-5 text-[16px] font-medium text-ink outline-none focus-visible:outline-2 focus-visible:outline-ink"
            />
            {!compact && (
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={onSkip} className="h-12 flex-1 basis-0 rounded-[24px] border-2 border-track bg-transparent px-[6px] text-[14px] font-bold text-ink">
                  {pt('swap.skip', { meal: header.meal })}
                </button>
                <button type="button" onClick={onNever} className="h-12 flex-1 basis-0 rounded-[24px] border-2 border-track bg-transparent px-[6px] text-[14px] font-bold text-ink">
                  {pt('swap.never')}
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </Sheet>
  );
}

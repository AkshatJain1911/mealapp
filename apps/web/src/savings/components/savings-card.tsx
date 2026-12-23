'use client';

import { useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Plate } from '@/home/components/plate';
import type { PlateOf } from '@/home/plate';
import { formatPaise } from '@/i18n';
import { st } from '@/i18n/savings';

/** A number that counts up over 600ms when it rises (straight to it with reduced motion, or when it falls). */
export function useCountUp(value: number, ms = 600): number {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    from.current = value;
    if (reduce || value <= start) {
      queueMicrotask(() => setShown(value));
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      const eased = 1 - Math.pow(1 - k, 3);
      setShown(Math.round(start + (value - start) * eased));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, ms, reduce]);
  return shown;
}

export type SavingsLine =
  | { kind: 'next'; paise: number; plate: PlateOf }
  | { kind: 'won'; dish: string; paise: number }
  | { kind: 'ask'; dish: string; paise: number; onAdd: () => void }
  | { kind: 'none' };

/**
 * Money saved, at the top of home: this week on the left, the total on the right. Below it, one line
 * about tonight: "Cook tonight and save ₹X", "Tonight's … saved you ₹X", or, after dinner time with
 * nothing confirmed, "Had the … tonight? Add ₹X". A new household with nothing saved yet sees what its
 * first home dinner saves, never ₹0. With no plan, only the total.
 */
export function SavingsCard({ week, total, since, noPlan, first, line, onOpen }: {
  week: number;
  total: number;
  /** "October": the month saving started. */
  since: string;
  noPlan: boolean;
  /** Nothing saved yet: "Your first home dinner saves about ₹X". Null when there's no dinner to name. */
  first: number | null;
  line: SavingsLine;
  onOpen: () => void;
}) {
  const w = useCountUp(week);
  const t = useCountUp(total);
  const inr = (p: number) => formatPaise(p);
  const head = first !== null
    ? <span className="block text-[26px] leading-[1.15] font-extrabold tracking-[-1px]">{st('card.first', { amount: inr(first) })}</span>
    : (
      <span className="flex items-end justify-between gap-3 px-3" style={{ paddingBottom: line.kind === 'none' ? 8 : 0 }}>
        <span>
          <span className="block text-[48px] leading-none font-extrabold tracking-[-2.6px]">{inr(noPlan ? t : w)}</span>
          <span className="mt-[6px] block text-[16px] font-bold tracking-[-0.2px]">{noPlan ? st('card.since', { month: since }) : st('card.week')}</span>
        </span>
        {!noPlan && (
          <span className="text-right">
            <span className="block text-[24px] leading-none font-extrabold tracking-[-0.9px]">{inr(t)}</span>
            <span className="mt-[6px] block text-[14px] font-semibold text-[#2B4030]">{st('card.total')}</span>
          </span>
        )}
      </span>
    );

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onOpen}
        aria-label={st('card.label', { week: inr(week), total: inr(total) })}
        className="box-border block w-full rounded-[34px] border-0 bg-[#B8E0A8] px-[10px] pt-[18px] pb-[10px] text-left text-[#14140F]"
      >
        {first !== null ? <span className="block px-3 pb-2">{head}</span> : head}
        {line.kind === 'next' && (
          <span className="mt-[15px] box-border flex min-h-14 items-center gap-3 rounded-[26px] bg-[#14140F] py-2 pr-[18px] pl-[10px] text-[#EFEDE7]">
            <Plate of={line.plate} size={40} background="#2A2A22" />
            <span className="min-w-0 flex-1 basis-0 text-[15px] leading-[1.3] font-semibold">{st('line.next')}</span>
            <span className="text-[22px] font-extrabold tracking-[-0.7px] text-[#B8E0A8]">{inr(line.paise)}</span>
          </span>
        )}
        {line.kind === 'won' && (
          <span className="hm-a mt-[15px] box-border flex min-h-14 items-center gap-3 rounded-[26px] bg-white/65 py-2 pr-[18px] pl-[11px]">
            <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#14140F]">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 12.5 9.5 18 20 6.5" stroke="#B8E0A8" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
            <span className="min-w-0 flex-1 basis-0 text-[15px] leading-[1.3] font-bold">{st('line.won', { dish: line.dish, amount: inr(line.paise) })}</span>
          </span>
        )}
        {/* Room for the "Add" button, which sits over the card (a button can't hold a button). */}
        {line.kind === 'ask' && <span aria-hidden="true" className="mt-[15px] block min-h-14" />}
      </button>
      {line.kind === 'ask' && (
        <button
          type="button"
          onClick={line.onAdd}
          className="absolute right-[10px] bottom-[10px] left-[10px] box-border flex min-h-14 items-center gap-3 rounded-[26px] border-0 bg-[#14140F] py-2 pr-[18px] pl-5 text-left text-[#EFEDE7]"
        >
          <span className="min-w-0 flex-1 basis-0 text-[15px] leading-[1.3] font-semibold">{st('line.ask', { dish: line.dish })}</span>
          <span className="text-[17px] font-extrabold text-[#B8E0A8]">{st('line.add', { amount: inr(line.paise) })}</span>
        </button>
      )}
    </div>
  );
}

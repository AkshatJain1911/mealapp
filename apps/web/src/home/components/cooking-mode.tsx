'use client';

import { useEffect, useState } from 'react';
import { ht } from '@/i18n/home';
import { Sheet } from '@/plan/components/sheet';
import type { CookStep } from '../cooking';
import { glowOf, type PlateOf } from '../plate';
import { Plate } from './plate';

/** Keeps the screen on while cooking, where the browser supports it; again after the tab comes back. */
function useWakeLock() {
  useEffect(() => {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    if (!nav.wakeLock) return;
    let lock: { release: () => Promise<void> } | null = null;
    let gone = false;
    const take = () => {
      if (document.visibilityState !== 'visible') return;
      nav.wakeLock!.request('screen').then((l) => {
        if (gone) void l.release();
        else lock = l;
      }).catch(() => { /* refused (battery saver, no gesture): cooking works without it */ });
    };
    take();
    document.addEventListener('visibilitychange', take);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', take);
      void lock?.release().catch(() => {});
    };
  }, []);
}

/** One large step at a time. The last step's button finishes the meal. */
export function CookingMode({ name, who, plate, steps, onClose, onDone }: {
  name: string;
  who: string;
  plate: PlateOf;
  steps: CookStep[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [at, setAt] = useState(0);
  useWakeLock();
  const step = steps[at];
  const last = at >= steps.length - 1;
  return (
    <Sheet
      label={name}
      onClose={onClose}
      className="top-0 flex flex-col overflow-hidden bg-paper px-5 pt-5"
      style={{ paddingTop: 'calc(20px + env(safe-area-inset-top))', paddingBottom: 'calc(26px + env(safe-area-inset-bottom))' }}
    >
      {(grab) => (
        <>
          <span aria-hidden="true" className="pointer-events-none absolute -inset-x-24 -top-[40px] h-[560px] opacity-40" style={{ background: `radial-gradient(closest-side, ${glowOf(plate)}, transparent)` }} />
          <div {...grab} className="relative flex items-center gap-3">
            <div className="min-w-0 flex-1 basis-0">
              <div className="text-[18px] font-extrabold tracking-[-0.5px]">{name}</div>
              <div className="mt-px text-[14px] text-muted">{who}</div>
            </div>
            <button
              type="button"
              onClick={onClose}
              onPointerDown={(e) => e.stopPropagation()}
              aria-label={ht('cook.stop')}
              className="flex size-[46px] shrink-0 items-center justify-center rounded-full border-0 bg-card text-ink"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <div className="relative mt-[18px] flex gap-[6px]" aria-hidden="true">
            {steps.map((_, k) => (
              <span key={k} className="h-[6px] flex-1 basis-0 overflow-hidden rounded-[3px] bg-track">
                {k <= at && <span className="bar-in block size-full bg-ink" />}
              </span>
            ))}
          </div>
          <div className="wp-scroll relative flex min-h-0 flex-1 basis-0 flex-col justify-center overflow-y-auto">
            {/* What you're making, while there's room for it. */}
            {!step?.list?.length && <div className="plate-in mx-auto mb-9 [@media(max-height:760px)]:hidden"><Plate of={plate} size={210} ring /></div>}
            <div className="text-[17px] font-bold text-muted">
              {ht('cook.step', { n: at + 1, of: steps.length })}
              {step?.dish && <span className="font-semibold">{` · ${step.dish}`}</span>}
            </div>
            <p key={at} aria-live="polite" className="step-in mt-3 mb-0 text-[31px] leading-[1.22] font-bold tracking-[-1px] max-[374px]:text-[26px]">
              {step?.text}
            </p>
            {step?.note && <div className="mt-3 rounded-[18px] bg-card px-4 py-3 text-[15px] leading-[1.45] font-semibold text-soft">{step.note}</div>}
            {step?.list && step.list.length > 0 && (
              <div className="mt-4 rounded-[28px] bg-card px-5 py-2">
                {step.list.map((t, k) => (
                  <div key={k} className="flex min-h-[38px] items-center text-[18px] font-semibold">{t}</div>
                ))}
              </div>
            )}
          </div>
          <div className="relative flex gap-2 pt-3">
            <button type="button" onClick={() => (at > 0 ? setAt(at - 1) : onClose())} className="h-16 rounded-[32px] border-0 bg-card px-[26px] text-[17px] font-bold text-ink">
              {ht('cook.back')}
            </button>
            <button
              type="button"
              onClick={() => (last ? onDone() : setAt(at + 1))}
              className="h-16 flex-1 basis-0 rounded-[32px] border-0 bg-cta text-[18px] font-bold text-cta-ink"
            >
              {ht(last ? 'cook.done' : 'cook.next')}
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}

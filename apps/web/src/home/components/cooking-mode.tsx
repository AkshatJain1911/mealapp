'use client';

import { useEffect, useState } from 'react';
import { ht } from '@/i18n/home';
import { Sheet } from '@/plan/components/sheet';
import type { CookStep } from '../cooking';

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
export function CookingMode({ name, who, steps, onClose, onDone }: {
  name: string;
  who: string;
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
      className="top-0 flex flex-col bg-[#FAD2BC] px-5 pt-5"
      style={{ paddingTop: 'calc(20px + env(safe-area-inset-top))', paddingBottom: 'calc(26px + env(safe-area-inset-bottom))' }}
    >
      {(grab) => (
        <>
          <div {...grab} className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[18px] font-extrabold tracking-[-0.5px]">{name}</div>
              <div className="mt-px text-[14px] text-[#3F3F36]">{who}</div>
            </div>
            <button
              type="button"
              onClick={onClose}
              onPointerDown={(e) => e.stopPropagation()}
              aria-label={ht('cook.stop')}
              className="flex size-[46px] shrink-0 items-center justify-center rounded-full border-0 bg-[rgba(255,255,255,0.65)]"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" stroke="#14140F" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <div className="mt-[18px] flex gap-[6px]" aria-hidden="true">
            {steps.map((_, k) => (
              <span key={k} className="h-[6px] flex-1 basis-0 rounded-[3px]" style={{ background: k <= at ? '#14140F' : 'rgba(20,20,15,0.16)' }} />
            ))}
          </div>
          <div className="wp-scroll flex min-h-0 flex-1 basis-0 flex-col justify-center overflow-y-auto">
            <div className="text-[17px] font-bold text-[#3F3F36]">
              {ht('cook.step', { n: at + 1, of: steps.length })}
              {step?.dish && <span className="font-semibold">{` · ${step.dish}`}</span>}
            </div>
            <p key={at} aria-live="polite" className="hm-a mt-3 mb-0 text-[31px] leading-[1.22] font-extrabold tracking-[-1px] max-[374px]:text-[26px]">
              {step?.text}
            </p>
            {step?.note && <div className="mt-3 rounded-[18px] bg-[rgba(255,255,255,0.6)] px-4 py-3 text-[15px] leading-[1.45] font-semibold text-[#3F3F36]">{step.note}</div>}
            {step?.list && step.list.length > 0 && (
              <div className="mt-4 rounded-[28px] bg-[rgba(255,255,255,0.6)] px-5 py-2">
                {step.list.map((t, k) => (
                  <div key={k} className="flex min-h-[38px] items-center text-[18px] font-semibold">{t}</div>
                ))}
              </div>
            )}
          </div>
          <div className="flex gap-2 pt-3">
            <button type="button" onClick={() => (at > 0 ? setAt(at - 1) : onClose())} className="h-16 rounded-[32px] border-0 bg-[rgba(255,255,255,0.65)] px-[26px] text-[17px] font-bold text-[#14140F]">
              {ht('cook.back')}
            </button>
            <button
              type="button"
              onClick={() => (last ? onDone() : setAt(at + 1))}
              className="h-16 flex-1 basis-0 rounded-[32px] border-0 bg-[#14140F] text-[18px] font-bold text-[#EFEDE7]"
            >
              {ht(last ? 'cook.done' : 'cook.next')}
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}

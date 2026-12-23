'use client';

import { m } from 'framer-motion';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { formatPaise } from '@/i18n';
import { ft, type LanguageCode } from '@/i18n/first-run';
import thali from '../welcome/thali.webp';
import { Count } from './count';

const DISHES = ['scene.dish.1', 'scene.dish.2', 'scene.dish.3', 'scene.dish.4', 'scene.dish.5', 'scene.dish.6'] as const;
const ROW = 64;
/** Where the reel stops after each spin (a place on the long strip of names): dosa, palak paneer, khichdi. */
const STOPS = [2, 13, 27, 42] as const;
const STRIP = Array.from({ length: STOPS[3] + 2 }, (_, i) => DISHES[i % DISHES.length]!);
/** Running cost of the week's dinners after each day, in rupees: seven come to 1,680, as in the savings scene. */
const TOTALS = [0, 255, 495, 705, 945, 1200, 1425, 1680] as const;
const BUDGET = 5400;

const SPIN = 1.7; // seconds
const REST = 0.75;
const START = 0.45;
const EASE = [0.12, 0.72, 0.16, 1] as const;

/** The thali is the wheel: it spins, the dish names race past, and each stop fills a day of the week. */
export function SpinScene({ lang, still }: { lang: LanguageCode; still: boolean }) {
  const [spins, setSpins] = useState(0);
  const [landed, setLanded] = useState(0);
  useEffect(() => {
    if (still) return;
    const ids: number[] = [];
    const at = (s: number, fn: () => void) => ids.push(window.setTimeout(fn, s * 1000));
    for (let k = 0; k < 3; k++) {
      at(START + k * (SPIN + REST), () => setSpins(k + 1));
      at(START + k * (SPIN + REST) + SPIN * 0.86, () => setLanded(k + 1));
    }
    // Then the rest of the week falls into place.
    for (let d = 4; d <= 7; d++) at(START + 3 * (SPIN + REST) + (d - 4) * 0.16, () => setLanded(d));
    return () => ids.forEach(clearTimeout);
  }, [still]);
  const turns = still ? 3 : spins;
  const days = still ? 7 : landed;
  const initials = Array.from({ length: 7 }, (_, d) => new Intl.DateTimeFormat(lang, { weekday: 'narrow', timeZone: 'UTC' }).format(Date.UTC(2026, 0, 5 + d)));

  return (
    <>
      <div className="absolute inset-x-0 top-0 z-10 flex justify-center gap-[7px]">
        {initials.map((d, i) => {
          const on = i < days;
          return (
            <m.span key={i} lang={lang} className={`grid size-[38px] place-items-center rounded-full text-[14px] font-bold ${on ? 'bg-coriander text-coriander-ink' : 'glass text-ink/70'}`} initial={false} animate={{ scale: on ? [0.7, 1.22, 1] : 1 }} transition={{ duration: 0.4 }}>
              {d}
            </m.span>
          );
        })}
      </div>

      <m.div className="absolute top-[6px] left-1/2 -ml-[195px] size-[390px] will-change-transform" initial={false} animate={{ rotate: turns * 800 }} transition={{ duration: still ? 0 : SPIN, ease: EASE }}>
        <Image src={thali} alt="" sizes="390px" className="size-full select-none" draggable={false} loading="eager" />
      </m.div>

      {/* The window the names run through, across the middle of the plate. */}
      <m.div
        key={`band-${days > 3 ? 3 : days}`}
        className="absolute inset-x-[14px] top-[166px] h-[70px] overflow-hidden rounded-[24px] bg-paper/80 shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.22),0_18px_40px_-12px_rgb(0_0_0/0.8)]"
        initial={false}
        animate={!still && days > 0 && days <= 3 ? { scale: [1, 1.07, 1] } : { scale: 1 }}
        transition={{ duration: 0.38, ease: 'easeOut' }}
      >
        <m.div className="will-change-transform" style={{ marginTop: 3 }} initial={false} animate={{ y: -STOPS[turns]! * ROW }} transition={{ duration: still ? 0 : SPIN, ease: EASE }}>
          {STRIP.map((d, i) => (
            <div key={i} lang={lang} className="grid place-items-center px-3 text-center text-[25px] leading-[1.1] font-semibold tracking-[-0.04em] whitespace-nowrap" style={{ height: ROW }}>{ft(lang, d)}</div>
          ))}
        </m.div>
        {/* Names fade as they enter and leave. */}
        <div className="absolute inset-0 bg-[linear-gradient(rgb(11_11_10/0.85),transparent_30%,transparent_70%,rgb(11_11_10/0.85))]" />
        {!still && days > 0 && days <= 3 && <m.div key={days} className="absolute inset-0 rounded-[24px] shadow-[inset_0_0_0_2.5px_var(--color-coriander)]" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.9, delay: 0.15 }} />}
      </m.div>
      {/* The pointer. */}
      {(['left-[4px] rotate-90', 'right-[4px] -rotate-90'] as const).map((c) => (
        <svg key={c} width="20" height="14" viewBox="0 0 20 14" className={`absolute top-[194px] ${c}`}><path d="M10 0.5L19 13H1Z" fill="var(--color-coriander)" /></svg>
      ))}

      <div className="glass absolute inset-x-0 bottom-0 rounded-[24px] bg-paper px-[18px] pt-[13px] pb-[15px]" style={{ backgroundColor: 'var(--color-paper)' }}>
        <div className="flex items-baseline justify-between gap-3">
          <span lang={lang} className="text-[13px] text-muted">{ft(lang, 'scene.week')}</span>
          <span className="text-[13px] whitespace-nowrap text-muted">
            <span className="text-[24px] font-semibold tracking-[-0.04em] text-ink"><Count to={TOTALS[days]!} duration={0.5} still={still} /></span> / {formatPaise(BUDGET * 100)}
          </span>
        </div>
        <div className="mt-[9px] h-[8px] overflow-hidden rounded-full bg-ink/15">
          <m.div className="h-full rounded-full bg-coriander" style={{ originX: 0 }} initial={false} animate={{ scaleX: TOTALS[days]! / BUDGET }} transition={{ duration: 0.5, ease: 'easeOut' }} />
        </div>
      </div>
    </>
  );
}

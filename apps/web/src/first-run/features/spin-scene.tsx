'use client';

import { m } from 'framer-motion';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { formatPaise } from '@/i18n';
import { ft, type LanguageCode } from '@/i18n/first-run';
import { Count } from './count';
import bhurji from '@/photos/bhurji.webp';
import dosa from '@/photos/dosa.webp';
import khichdi from '@/photos/khichdi.webp';
import palakPaneer from '@/photos/palak-paneer.webp';
import pavBhaji from '@/photos/pav-bhaji.webp';
import pulao from '@/photos/pulao.webp';
import rajma from '@/photos/rajma.webp';

/** What is on the wheel, clockwise, with an example cost for 3 people in rupees. Seven come to 1,680, as in the savings scene. */
const DISHES = [
  { name: 'scene.dish.1', cost: 195, photo: khichdi },
  { name: 'scene.dish.3', cost: 255, photo: pavBhaji },
  { name: 'scene.dish.4', cost: 270, photo: palakPaneer },
  { name: 'scene.dish.5', cost: 225, photo: pulao },
  { name: 'scene.dish.2', cost: 255, photo: dosa },
  { name: 'scene.dish.6', cost: 240, photo: bhurji },
  { name: 'scene.dish.7', cost: 240, photo: rajma },
] as const;
/** Which dish each day lands on, Monday first. */
const LANDS = [4, 2, 0, 5, 1, 6, 3] as const;
const BUDGET = 5400;
const spent = (days: number) => LANDS.slice(0, days).reduce<number>((sum, d) => sum + DISHES[d]!.cost, 0);

const SEG = 360 / DISHES.length;
const R = 150;
const CX = 175;
const CY = 194;
const at = (deg: number, r: number) => `${(R + r * Math.sin((deg * Math.PI) / 180)).toFixed(2)} ${(R - r * Math.cos((deg * Math.PI) / 180)).toFixed(2)}`;
const WEDGE = `M${R} ${R}L${at(-SEG / 2, R)}A${R} ${R} 0 0 1 ${at(SEG / 2, R)}Z`;
const plateX = (day: number) => 14 + 46 * (day + 0.5);

const TURN = 1; // seconds for the wheel to come to rest
const HOLD = 0.65; // the result stays up to be read
const FLY = 0.28; // then goes to its day
const FINGER = 0.8; // the finger comes, taps halfway, and leaves
const wait = (s: number, ids: number[], fn: () => void) => ids.push(window.setTimeout(fn, s * 1000));

/** ask: waiting for a tap; turn: spinning; won: the result is up; fly: it is on its way to its day. */
type Phase = 'ask' | 'turn' | 'won' | 'fly';

/**
 * A prize wheel of dinners. A finger taps Spin twice to show how it works, then the week fills up.
 * The button is real: a tap takes over from the demo and each spin plans the next day.
 */
export function SpinScene({ lang, still }: { lang: LanguageCode; still: boolean }) {
  const [{ rot, day, phase, filled }, set] = useState<{ rot: number; day: number; phase: Phase; filled: number }>({ rot: 0, day: 0, phase: 'ask', filled: still ? 7 : 0 });
  const [demo, setDemo] = useState(!still);
  const [tap, setTap] = useState(0);
  const timers = useRef<number[]>([]);
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };

  const spin = useCallback((d: number, then?: () => void) => {
    const turn = still ? 0 : TURN;
    set((s) => ({ rot: Math.ceil(s.rot / 360) * 360 + 360 * 3 - LANDS[d]! * SEG, day: d, phase: 'turn', filled: d }));
    wait(turn, timers.current, () => set((s) => ({ ...s, phase: 'won' })));
    wait(turn + HOLD, timers.current, () => set((s) => ({ ...s, phase: 'fly' })));
    wait(turn + HOLD + (still ? 0 : FLY * 0.8), timers.current, () => {
      set((s) => ({ ...s, phase: 'ask', filled: d + 1, day: Math.min(d + 1, 6) }));
      then?.();
    });
  }, [still]);

  useEffect(() => {
    if (still) return;
    const ids = timers.current;
    const press = (d: number, after: number, then: () => void) => {
      wait(after - FINGER / 2, ids, () => setTap(d + 1));
      wait(after, ids, () => spin(d, then));
    };
    press(0, 0.55, () => press(1, 0.45, () => {
      // Then the rest of the week falls into place.
      for (let n = 3; n <= 7; n++) wait(0.05 + (n - 3) * 0.05, ids, () => set((s) => ({ ...s, filled: n, day: n - 1 })));
      wait(0.4, ids, () => setDemo(false));
    }));
    return () => { ids.forEach(clearTimeout); ids.length = 0; };
  }, [still, spin]);

  const busy = phase !== 'ask';
  const ready = !busy && filled >= (demo ? 3 : 7);
  const won = DISHES[LANDS[day]!]!;
  const up = phase === 'won' || phase === 'fly';
  const weekday = (d: number, weekday: 'long' | 'narrow') => new Intl.DateTimeFormat(lang, { weekday, timeZone: 'UTC' }).format(Date.UTC(2026, 0, 5 + d));

  return (
    <>
      <div aria-hidden="true">
        <m.div key={ready ? 'ready' : day} lang={lang} className={`absolute inset-x-0 top-0 text-center text-[18px] leading-[26px] font-semibold tracking-[-0.03em] whitespace-nowrap ${ready ? 'text-coriander' : ''}`} initial={still ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
          {ready ? ft(lang, 'scene.ready') : ft(lang, 'scene.ask', { day: weekday(day, 'long') })}
        </m.div>

        {/* The wheel: a dish on every slice. */}
        <div className="absolute rounded-full shadow-[0_0_0_5px_rgb(255_255_255/0.14),0_24px_60px_-10px_#000]" style={{ left: CX - R, top: CY - R, width: 2 * R, height: 2 * R }}>
          <m.div className="absolute inset-0 overflow-hidden rounded-full will-change-transform" initial={false} animate={{ rotate: rot }} transition={{ duration: still ? 0 : TURN, ease: [0.16, 0.66, 0.14, 1] }}>
            <svg viewBox={`0 0 ${2 * R} ${2 * R}`} className="absolute inset-0 size-full">
              {DISHES.map((d, i) => {
                const hit = up && i === LANDS[day];
                return <path key={d.name} d={WEDGE} transform={`rotate(${i * SEG} ${R} ${R})`} fill={hit ? 'var(--color-coriander)' : i % 2 ? '#141412' : '#2a2a25'} stroke="#fbfaf5" strokeOpacity="0.3" strokeWidth="1.5" />;
              })}
            </svg>
            {DISHES.map((d, i) => (
              <div key={d.name} className="absolute inset-0" style={{ transform: `rotate(${i * SEG}deg)` }}>
                <span lang={lang} className={`absolute top-[11px] left-1/2 grid h-[36px] w-[104px] -translate-x-1/2 place-items-center text-center text-[14px] leading-[17px] font-bold tracking-[-0.02em] ${up && i === LANDS[day] ? 'text-coriander-ink' : 'text-ink'}`}>{ft(lang, d.name)}</span>
                <Image src={d.photo} alt="" sizes="64px" className="absolute top-[47px] left-1/2 size-[58px] -translate-x-1/2 select-none" draggable={false} loading="eager" />
              </div>
            ))}
          </m.div>
        </div>

        {/* The pointer, knocked by each wedge as it passes. */}
        <m.svg key={`p${rot}`} width="28" height="36" viewBox="-1 -5 28 36" className="absolute z-10" style={{ left: CX - 14, top: CY - R - 18, originX: 0.5, originY: 0.2 }} initial={false} animate={phase === 'turn' && !still ? { rotate: [0, -24, -8, -24, -8, -24, -6, -22, -4, -18, 0, -14, 0] } : { rotate: 0 }} transition={{ duration: phase === 'turn' ? TURN * 0.8 : 0.1, ease: 'linear' }}>
          <path d="M13 29L2.6 11.5A12 12 0 1 1 23.4 11.5Z" fill="var(--color-coriander)" stroke="#0b0b0a" strokeWidth="2" />
        </m.svg>
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={() => {
          clear();
          setDemo(false);
          setTap(0);
          spin(filled >= 7 ? 0 : filled);
        }}
        className="pointer-events-auto absolute z-10 grid size-[82px] place-items-center rounded-full"
        style={{ left: CX - 41, top: CY - 41 }}
      >
        {/* Breathes while it waits for a tap. */}
        {!still && !busy && <m.span className="absolute inset-0 rounded-full border-2 border-ink" animate={{ scale: [1, 1.4], opacity: [0.7, 0] }} transition={{ duration: 1.3, repeat: Infinity, ease: 'easeOut' }} />}
        <m.span key={`b${rot}`} lang={lang} className="relative grid size-full place-items-center rounded-full bg-ink px-1 text-center text-[18px] leading-[1.1] font-extrabold tracking-[-0.04em] text-paper shadow-[0_0_0_4px_rgb(11_11_10/0.7),0_10px_24px_rgb(0_0_0/0.6)]" initial={false} animate={busy && !still ? { scale: [1, 0.86, 1] } : { scale: 1 }} transition={{ duration: 0.3 }}>
          {ft(lang, 'scene.spin')}
        </m.span>
      </button>

      <div aria-hidden="true">
        {/* A finger shows where to tap. */}
        {demo && tap > 0 && phase !== 'won' && phase !== 'fly' && filled < 2 && (
          <m.svg key={`f${tap}`} width="58" height="58" viewBox="0 0 24 24" className="absolute z-20 drop-shadow-[0_6px_10px_rgb(0_0_0/0.6)]" style={{ left: CX - 6, top: CY + 2, originX: 0.33, originY: 0.1 }} initial={{ x: 70, y: 80, opacity: 0 }} animate={{ x: [70, 0, 0, 0, 40], y: [80, 6, 0, 6, 60], scale: [1, 1, 0.84, 1, 1], opacity: [0, 1, 1, 1, 0] }} transition={{ duration: FINGER, times: [0, 0.38, 0.5, 0.62, 1], ease: 'easeOut' }}>
            <path d="M6 4a2 2 0 0 1 4 0v5a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L6 14Z" fill="#fbfaf5" stroke="#0b0b0a" strokeWidth="1.2" strokeLinejoin="round" />
          </m.svg>
        )}

        {/* The week: seven empty plates, filled one spin at a time. */}
        <div className="glass absolute inset-x-0 top-[298px] z-10 h-[106px] rounded-[24px]" style={{ backgroundColor: 'var(--color-paper)' }}>
          {Array.from({ length: 7 }, (_, d) => {
            const full = d < filled;
            const next = d === day && !ready;
            return (
              <div key={d} className="absolute top-[10px] w-[46px] text-center" style={{ left: plateX(d) - 23 }}>
                <div className={`relative mx-auto size-[34px] rounded-full ${next ? 'shadow-[0_0_0_2px_var(--color-coriander)]' : full ? '' : 'shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.3)]'}`}>
                  <m.div className="size-full overflow-hidden rounded-full" initial={false} animate={full ? { scale: still ? 1 : [0.3, 1.25, 1], opacity: 1 } : { scale: 0.3, opacity: 0 }} transition={{ duration: still ? 0 : 0.35 }}>
                    <Image src={DISHES[LANDS[d]!]!.photo} alt="" sizes="64px" className="size-full" draggable={false} loading="eager" />
                  </m.div>
                </div>
                <span lang={lang} className={`mt-[3px] block text-[11px] leading-[14px] font-bold ${full || next ? 'text-ink' : 'text-muted'}`}>{weekday(d, 'narrow')}</span>
              </div>
            );
          })}
          <div className="absolute inset-x-[16px] bottom-[11px]">
            <div className="flex items-baseline justify-between text-[11.5px] leading-[17px] whitespace-nowrap text-muted">
              <span lang={lang}>{ft(lang, 'scene.week')} <span className="ml-[2px] text-[15px] font-bold text-ink"><Count to={spent(filled)} duration={0.5} still={still} /></span></span>
              <span lang={lang}>{ft(lang, 'scene.budget')} {formatPaise(BUDGET * 100)}</span>
            </div>
            <div className="mt-[3px] h-[6px] overflow-hidden rounded-full bg-ink/15">
              <m.div className="h-full rounded-full bg-coriander" style={{ originX: 0 }} initial={false} animate={{ scaleX: spent(filled) / BUDGET }} transition={{ duration: 0.5, ease: 'easeOut' }} />
            </div>
          </div>
        </div>
        <div lang={lang} className="absolute inset-x-0 bottom-0 text-center text-[10.5px] leading-[13px] text-muted">{ft(lang, 'scene.example')}</div>

        {/* The result comes out of the wheel, is read, then goes to its day. */}
        {up && (
          <m.div
            key={rot}
            className="absolute z-20 w-[236px] rounded-[24px] bg-coriander px-4 pt-[66px] pb-[15px] text-center text-coriander-ink shadow-[0_24px_50px_-8px_#000]"
            style={{ left: CX - 118, top: CY - 42 }}
            initial={still ? false : { y: -84, scale: 0.35, opacity: 0 }}
            animate={phase === 'won' || still ? { x: 0, y: 0, scale: 1, opacity: 1 } : { x: plateX(day) - CX, y: 82, scale: 0.1, opacity: 0.7 }}
            transition={phase === 'won' ? { type: 'spring', stiffness: 330, damping: 21, opacity: { duration: 0.1 } } : { duration: FLY, ease: [0.5, 0, 0.8, 0.5] }}
          >
            <Image src={won.photo} alt="" sizes="116px" className="absolute -top-[54px] left-1/2 size-[116px] -translate-x-1/2 rounded-full shadow-[0_0_0_5px_var(--color-coriander),0_16px_30px_-6px_rgb(0_0_0/0.6)]" draggable={false} loading="eager" />
            <span lang={lang} className="block text-[13px] leading-[18px] font-semibold">{weekday(day, 'long')}</span>
            <span lang={lang} className="block text-[25px] leading-[30px] font-extrabold tracking-[-0.045em]">{ft(lang, won.name)}</span>
            <span lang={lang} className="mt-[3px] block text-[14px] leading-[19px] font-semibold">{ft(lang, 'scene.for', { x: formatPaise(won.cost * 100) })}</span>
          </m.div>
        )}
      </div>
      <span role="status" className="sr-only">{!demo && up ? `${weekday(day, 'long')}: ${ft(lang, won.name)}, ${ft(lang, 'scene.for', { x: formatPaise(won.cost * 100) })}` : ''}</span>
    </>
  );
}

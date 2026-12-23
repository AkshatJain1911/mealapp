'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { savedLanguage } from '@/first-run/storage';
import { translate } from '@/i18n';
import chickenCurry from '@/photos/chicken-curry.webp';
import dhokla from '@/photos/dhokla.webp';
import dosa from '@/photos/dosa.webp';
import khichdi from '@/photos/khichdi.webp';
import palakPaneer from '@/photos/palak-paneer.webp';
import poha from '@/photos/poha.webp';
import pulao from '@/photos/pulao.webp';
import rajma from '@/photos/rajma.webp';
import { isUnplanned, wholeWeek } from '../from-today';
import type { PlanState } from '../types';
import { dayText, inLanguage, weekLine } from '../first-week';
import { lunchText, weekPlate } from '../view';
import { Thali } from './thali';

const STEPS = ['planning.meals', 'planning.budget', 'planning.groceries', 'planning.almost'] as const;
const DAYS = [0, 1, 2, 3, 4, 5, 6] as const;

/** How long the loader stays: the bar fills over it, and it ends with the week full. A saved plan skips it. */
export const LOADER_MS = 9000;
/** Time kept for the week to land day by day, however long planning took. */
export const REVEAL_MS = 4500;
/** At the end, the whole week stays up this long. */
const FINALE_MS = 1700;

/**
 * Shown while a week is planned: a ring of real dishes spins to a stop, and the person's own days land in
 * the middle one by one, over a bar with what is happening written on it. `coming` is the finished plan,
 * null until it is ready. Planning blocks the main thread on a slow phone, so the ring and the bar are
 * CSS transforms, which keep running (see .pl-* in globals.css).
 */
export function PlanningLoader({ coming, veg }: { coming: { plan: PlanState; ms: number } | null; veg: boolean }) {
  const lang = savedLanguage();
  const t = inLanguage(lang);
  const planned = coming ? DAYS.flatMap((_, d) => (isUnplanned(coming.plan, d) ? [] : [d])) : [];
  const whole = coming && wholeWeek(coming.plan);
  const count = planned.length;
  /** How many days have landed; one more than there are is the finale. */
  const [landed, setLanded] = useState(0);
  const ms = coming?.ms ?? 0;

  useEffect(() => {
    if (!count) return;
    const gap = Math.min(1300, (ms - FINALE_MS) / count);
    const ids = Array.from({ length: count + 1 }, (_, k) => window.setTimeout(() => setLanded(k + 1), k * gap));
    return () => ids.forEach(clearTimeout);
  }, [count, ms]);

  const done = count > 0 && landed > count;
  const day = landed > 0 ? planned[Math.min(landed, count) - 1] : undefined;
  const line = coming && weekLine(t, coming.plan);
  const ring = [rajma, dosa, palakPaneer, poha, khichdi, dhokla, pulao, veg ? palakPaneer : chickenCurry].slice(0, veg ? 7 : 8);

  return (
    <div className="relative mx-auto flex h-full max-w-[430px] flex-col items-center justify-center overflow-hidden px-5 text-center text-ink">
      <p role="status" lang={lang} className="m-0 text-[26px] leading-[1.25] max-[340px]:text-[21px] font-semibold tracking-[-0.04em]">{translate(lang, 'planning.title')}</p>

      <div aria-hidden="true" className="relative mt-6 size-[330px] shrink-0 [@media(max-height:700px)]:-my-9 [@media(max-height:700px)]:scale-[0.76] [@media(max-height:600px)]:-my-[68px] [@media(max-height:600px)]:scale-[0.62]">
        <div className="absolute inset-[34px] rounded-full border border-white/10" />
        <div className="plate-turn absolute inset-0">
          <div className="pl-ring absolute inset-0 will-change-transform" style={{ animationDuration: `${LOADER_MS}ms` }}>
            {ring.map((photo, i) => {
              const a = (i / ring.length) * 2 * Math.PI;
              return (
                <Image
                  key={i} src={photo} alt="" sizes="76px" draggable={false} loading="eager"
                  className="absolute size-[76px] rounded-full shadow-[0_10px_24px_#000]"
                  style={{ left: 127 + 127 * Math.sin(a), top: 127 - 127 * Math.cos(a) }}
                />
              );
            })}
          </div>
        </div>
        <div className="absolute inset-[85px] rounded-full shadow-[0_0_70px_10px_rgb(205_245_106/0.16)]">
          <span className="plate absolute inset-0 rounded-full" />
          {coming && day !== undefined && <span key={day} className="pl-land absolute inset-0"><Thali dishes={weekPlate(coming.plan, day)} size={160} ring /></span>}
        </div>
      </div>

      <div aria-hidden="true" className="mt-5 grid h-[78px] w-full shrink-0 content-start">
        {done && line ? (
          <div className="wp-a">
            <div lang={lang} className="text-[30px] leading-[1.2] font-bold tracking-[-0.045em]">{t('week.title')}</div>
            <div lang={lang} className={`mt-1 text-[15px] font-semibold ${line.warn ? 'text-warn' : 'text-coriander'}`}>{line.text}</div>
          </div>
        ) : coming && day !== undefined ? (
          <div key={day} className="wp-a">
            <div lang={lang} className="text-[14px] font-semibold text-muted">{dayText(t, coming.plan, day)}</div>
            <div className="mt-1 line-clamp-2 text-[20px] leading-[1.25] font-semibold tracking-[-0.03em]">{lunchText(coming.plan, day)}</div>
          </div>
        ) : null}
      </div>

      <div aria-hidden="true" className="mt-3 grid w-full shrink-0 grid-cols-7 gap-1">
        {DAYS.map((i) => {
          const past = coming !== null && !planned.includes(i);
          const full = coming && (past || planned.indexOf(i) < landed);
          return (
            <div key={i} className={`grid justify-items-center gap-[6px] ${past ? 'opacity-45 saturate-75' : ''}`}>
              <span className={`grid size-[38px] place-items-center rounded-full ${full ? '' : 'border-[1.5px] border-dashed border-white/25'}`}>
                {full && <span className="pl-land block"><Thali dishes={weekPlate(whole!, i)} size={38} /></span>}
              </span>
              <span lang={lang} className={`text-[11px] leading-[1.3] font-semibold ${full ? 'text-ink' : 'text-muted'}`}>{coming ? dayText(t, coming.plan, i, true) : '\u00a0'}</span>
            </div>
          );
        })}
      </div>

      <div aria-hidden="true" lang={lang} className="glass relative mt-6 grid h-[52px] w-full shrink-0 place-items-center overflow-hidden rounded-full text-[15px] leading-[1.3] font-semibold">
        <span className="pl-bar absolute inset-0 rounded-full border-r-[3px] border-coriander bg-[#43581f]" style={{ animationDuration: `${LOADER_MS}ms` }} />
        {STEPS.map((s, i) => (
          <span
            key={s}
            className={`${i === STEPS.length - 1 ? 'pl-step-last' : 'pl-step'} relative col-start-1 row-start-1 px-4`}
            style={{ animationDuration: `${LOADER_MS / STEPS.length}ms`, animationDelay: `${(i * LOADER_MS) / STEPS.length}ms` }}
          >
            {translate(lang, s)}
          </span>
        ))}
      </div>
    </div>
  );
}

'use client';

import { m } from 'framer-motion';
import Image from 'next/image';
import { formatPaise } from '@/i18n';
import { ft, type LanguageCode } from '@/i18n/first-run';
import { BasketFront } from '@/groceries/components/basket';
import { GROCERY_PHOTOS } from '@/groceries/grocery-photos';
import palakPaneer from '@/photos/palak-paneer.webp';
import { Count } from './count';

/**
 * What tonight's dish needs, at example prices in rupees. Three are chosen, one after the other; the
 * onions are at home already, so they stay out. `lie`: where it lands in the basket.
 */
const NEEDS = [
  { id: 'spinach', name: 'scene.item.palak', price: 30, pick: 2.5, lie: { x: 98, r: -9 } },
  { id: 'paneer', name: 'scene.item.paneer', price: 96, pick: 3.2, lie: { x: 175, r: 5 } },
  { id: 'tomato', name: 'scene.item.tomato', price: 28, pick: 3.9, lie: { x: 252, r: -5 } },
  { id: 'onion', name: 'scene.item.onion', price: null, pick: null, lie: null },
] as const;
const PICKED = NEEDS.filter((n) => n.price !== null);
const TOTAL = PICKED.reduce((sum, n) => sum + n.price, 0);

/** Seconds: the ingredients come out of the dish, the order button lights up, a tap presses it. */
const OUT = 1.1;
const READY = 4.75;
const TAP = 5.6;

const CARD_H = 96;
const PLATE = { x: 51, y: 48 };
const TILE = 62;
const TILE_Y = 118;
const RIM_TOP = 276;
const tileX = (i: number) => 43.75 + i * 87.5;

const Photo = ({ id }: { id: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- already the size it is shown at
  <img src={GROCERY_PHOTOS[id]!.src} alt="" width={TILE} height={TILE} draggable={false} className="block" style={{ width: TILE, height: TILE, borderRadius: 22, boxShadow: '0 0 0 2px var(--color-paper)' }} />
);

/** A meal is planned, what it needs comes out of it, you choose, and Instamart brings it. */
export function CartScene({ lang, still }: { lang: LanguageCode; still: boolean }) {
  return (
    <>
      {/* 1. The planned meal. */}
      <m.div
        className="absolute inset-x-0 top-0 flex items-center gap-[14px] rounded-[32px] bg-[#222220] pr-4 pl-[10px] text-left"
        style={{ height: CARD_H }}
        initial={still ? false : { y: -36, opacity: 0, scale: 0.94 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ delay: 0.15, type: 'spring', stiffness: 260, damping: 20 }}
      >
        <m.div className="size-[82px] shrink-0" initial={false} animate={still ? {} : { scale: [1, 0.9, 1.08, 1] }} transition={{ delay: OUT - 0.15, duration: 0.5 }}>
          <Image src={palakPaneer} alt="" sizes="96px" className="size-full" draggable={false} loading="eager" />
        </m.div>
        <div lang={lang} className="min-w-0 flex-1">
          <div className="text-[13px] font-medium text-muted">{ft(lang, 'scene.tonight')}</div>
          <div className="mt-[2px] text-[22px] leading-[1.15] font-bold tracking-[-0.03em]">{ft(lang, 'scene.dish.4')}</div>
        </div>
      </m.div>

      {/* 2. What it needs, out of the plate. */}
      {NEEDS.map((n, i) => {
        const x = tileX(i);
        return (
          <div key={n.id} className="absolute w-[84px] text-center" style={{ left: x - 42, top: TILE_Y }}>
            <m.div
              className="relative mx-auto"
              style={{ width: TILE, height: TILE }}
              initial={still ? false : { x: PLATE.x - x, y: PLATE.y - TILE_Y - TILE / 2, scale: 0.2, opacity: 0 }}
              animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
              transition={{ delay: OUT + i * 0.11, type: 'spring', stiffness: 210, damping: 19, opacity: { delay: OUT + i * 0.11, duration: 0.1 } }}
            >
              <m.div initial={still ? false : { opacity: 1 }} animate={{ opacity: n.pick === null ? 0.35 : 1 }} transition={{ delay: READY - 0.5, duration: 0.3 }}>
                <Photo id={n.id} />
              </m.div>
              {n.pick !== null && (
                <m.span className="absolute -right-[7px] -bottom-[5px] grid size-[26px] place-items-center rounded-full bg-ink ring-[3px] ring-paper" initial={still ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ delay: n.pick, type: 'spring', stiffness: 520, damping: 20 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M4 12.5 9.5 18 20 6.5" stroke="var(--color-paper)" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </m.span>
              )}
              {n.pick !== null && !still && <Touch at={n.pick - 0.28} />}
            </m.div>
            <m.div initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: OUT + 0.45 + i * 0.11, duration: 0.25 }}>
              <div lang={lang} className={`mt-[9px] truncate leading-[17px] font-bold ${lang === 'ta' ? 'text-[11px]' : 'text-[13px]'}`}>{ft(lang, n.name)}</div>
              <div lang={lang} className="truncate text-[12px] leading-[16px] text-muted tabular-nums">{n.price === null ? ft(lang, 'scene.have') : formatPaise(n.price * 100)}</div>
            </m.div>
          </div>
        );
      })}

      {/* 3. The chosen ones, thrown in the basket. */}
      {PICKED.map((n) => {
        const i = NEEDS.indexOf(n);
        const from = { x: tileX(i) - TILE / 2, y: TILE_Y };
        const to = { x: n.lie.x - TILE / 2, y: RIM_TOP - 42 };
        return (
          <m.div
            key={n.id}
            className="absolute top-0 left-0"
            initial={still ? false : { x: from.x, y: from.y, opacity: 0 }}
            animate={{ x: [from.x, (from.x + to.x) / 2, to.x], y: [from.y, from.y - 46, to.y], rotate: [0, -14, n.lie.r], scale: [1, 1.12, 1], opacity: 1 }}
            transition={{ delay: n.pick + 0.08, duration: 0.6, times: [0, 0.38, 1], ease: ['easeOut', 'easeIn'], opacity: { delay: n.pick + 0.08, duration: 0.01 } }}
          >
            <Photo id={n.id} />
          </m.div>
        );
      })}

      {/* 4. Bought on Instamart. */}
      <div className="absolute inset-x-0 bottom-0" style={{ top: RIM_TOP }}>
        <BasketFront
          label={
            <m.span lang={lang} initial={still ? false : { opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: READY - 0.2, duration: 0.25 }}>
              {ft(lang, 'scene.items', { n: PICKED.length })}
            </m.span>
          }
        />
        <div className="absolute inset-x-0 top-[50px] flex items-center justify-between gap-2 rounded-[34px] bg-bar py-[8px] pr-[8px] pl-[20px] text-left">
          <div className="min-w-0">
            <div className="text-[22px] leading-[1.15] font-extrabold tracking-[-0.03em]"><Count to={TOTAL} delay={PICKED[0]!.pick + 0.6} duration={PICKED[2]!.pick - PICKED[0]!.pick + 0.2} still={still} /></div>
            <div lang={lang} className="mt-[2px] text-[12px] leading-[14px] text-muted">{ft(lang, 'scene.example')}</div>
          </div>
          <m.div
            lang={lang}
            className="relative grid h-[54px] shrink-0 place-items-center rounded-full bg-[#FF6A2B] px-[18px] text-[15px] font-extrabold tracking-[-0.02em] whitespace-nowrap text-[#14140F]"
            initial={still ? false : { scale: 0.7, opacity: 0 }}
            animate={still ? { scale: 1, opacity: 1 } : { scale: [0.7, 1.05, 1, 1, 0.93, 1], opacity: [0, 1, 1, 1, 1, 1] }}
            transition={{ delay: READY, duration: TAP - READY + 0.4, times: [0, 0.2, 0.3, 0.64, 0.76, 1] }}
          >
            {ft(lang, 'scene.buy')}
            {!still && <Touch at={TAP - 0.12} />}
          </m.div>
        </div>
      </div>
    </>
  );
}

/** A fingertip pressing and letting go, so it reads as something you do. */
function Touch({ at }: { at: number }) {
  return (
    <m.span
      className="absolute top-1/2 left-1/2 -mt-[22px] -ml-[22px] size-[44px] rounded-full border-2 border-white bg-white/45"
      initial={{ opacity: 0, scale: 1.5 }}
      animate={{ opacity: [0, 1, 1, 0], scale: [1.5, 0.85, 0.85, 1.5] }}
      transition={{ delay: at, duration: 0.55, times: [0, 0.35, 0.55, 1] }}
    />
  );
}

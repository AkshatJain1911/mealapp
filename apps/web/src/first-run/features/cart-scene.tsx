'use client';

import { m } from 'framer-motion';
import { formatPaise } from '@/i18n';
import { ft, type LanguageCode } from '@/i18n/first-run';
import { BasketFront } from '@/groceries/components/basket';
import { GROCERY_PHOTOS } from '@/groceries/grocery-photos';
import { Count } from './count';

/** Three lines of the list, at example prices in rupees. Each is ticked, then thrown in the basket. */
const LINES = [
  { id: 'toor-dal', name: 'scene.item.dal', price: 184, at: 0.7, x: 118, r: -8 },
  { id: 'paneer', name: 'scene.item.paneer', price: 96, at: 1.35, x: 166, r: 6 },
  { id: 'tomato', name: 'scene.item.tomato', price: 28, at: 2.0, x: 214, r: -4 },
] as const;
/** Then the rest of the week's list drops in at once: across, height above the rim, tilt. */
const REST = [
  ['spinach', 46, 54, 8], ['potato', 94, 56, -10], ['rice', 142, 54, 5], ['cauliflower', 190, 56, -6], ['carrot', 238, 54, 9], ['rajma', 278, 50, -8],
  ['onion', 22, 34, -6], ['eggs', 70, 36, 7], ['lemon', 262, 36, -9], ['milk', 296, 32, 6],
] as const;
const RAIN = 2.75;
const TOTAL = 2140;
const COUNT = 34;

const ITEM = 50;
const RIM_TOP = 268;
const ROW = 62;

const Photo = ({ id, size }: { id: string; size: number }) => (
  // eslint-disable-next-line @next/next/no-img-element -- already the size it is shown at
  <img src={GROCERY_PHOTOS[id]!.src} alt="" width={size} height={size} draggable={false} className="block" style={{ width: size, height: size, borderRadius: size * 0.35, boxShadow: '0 0 0 2px var(--color-paper)' }} />
);

/** The week's list is ticked off, falls into one basket, and the total adds up. */
export function CartScene({ lang, still }: { lang: LanguageCode; still: boolean }) {
  return (
    <>
      <div className="absolute inset-x-1 top-0">
        {LINES.map((l) => (
          <div key={l.id} className="flex items-center gap-[14px]" style={{ height: ROW }}>
            <span className="relative grid size-[28px] shrink-0 place-items-center rounded-full border-2 border-ink/40">
              <m.span className="absolute -inset-[2px] grid place-items-center rounded-full bg-ink" initial={still ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ delay: l.at, type: 'spring', stiffness: 520, damping: 22 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M4 12.5 9.5 18 20 6.5" stroke="var(--color-paper)" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </m.span>
            </span>
            <Photo id={l.id} size={ITEM} />
            <span lang={lang} className="min-w-0 flex-1 truncate text-left text-[17px] font-bold">{ft(lang, l.name)}</span>
            <span className="text-[16px] font-bold tabular-nums">{formatPaise(l.price * 100)}</span>
          </div>
        ))}
      </div>

      {/* The heap, behind the rim. */}
      {REST.map(([id, x, up, r], i) => (
        <m.div key={id} className="absolute left-0" style={{ top: RIM_TOP - up, x: x - ITEM / 2, rotate: r }} initial={still ? false : { y: -150, opacity: 0 }} animate={{ y: [-150, 6, 0], opacity: [0, 1, 1] }} transition={{ delay: RAIN + i * 0.06, duration: 0.42, times: [0, 0.8, 1], ease: ['easeIn', 'easeOut'] }}>
          <Photo id={id} size={ITEM} />
        </m.div>
      ))}
      {LINES.map((l, i) => {
        // From its photo in the list, up and over, down behind the rim.
        const from = { x: 46, y: i * ROW + (ROW - ITEM) / 2 };
        const to = { x: l.x - ITEM / 2, y: RIM_TOP - 34 };
        return (
          <m.div key={l.id} className="absolute top-0 left-0" initial={still ? false : { x: from.x, y: from.y, opacity: 0 }} animate={{ x: [from.x, (from.x + to.x) / 2, to.x], y: [from.y, from.y - 44, to.y], rotate: [0, -14, l.r], scale: [1, 1.2, 1], opacity: [1, 1, 1] }} transition={{ delay: l.at + 0.12, duration: 0.62, times: [0, 0.4, 1], ease: ['easeOut', 'easeIn'], opacity: { delay: l.at + 0.12, duration: 0.01 } }}>
            <Photo id={l.id} size={ITEM} />
          </m.div>
        );
      })}

      <m.div className="absolute inset-x-0 bottom-0 origin-bottom" style={{ top: RIM_TOP }} initial={false} animate={still ? {} : { y: [0, 4, 0, 4, 0, 4, 0, 7, 0] }} transition={{ duration: 3, times: [0.46, 0.49, 0.53, 0.68, 0.72, 0.9, 0.93, 0.96, 1], delay: 0.1 }}>
        <BasketFront label={<m.span lang={lang} initial={still ? false : { opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: RAIN + 0.7, duration: 0.25 }}>{ft(lang, 'scene.items', { n: COUNT })}</m.span>} />
        <div className="absolute inset-x-0 top-[56px] flex items-center justify-between rounded-[32px] bg-bar py-[9px] pr-[9px] pl-[20px] text-left">
          <div>
            <div className="text-[22px] leading-[1.15] font-extrabold tracking-[-0.03em]"><Count to={TOTAL} delay={RAIN} duration={0.9} still={still} /></div>
            <div lang={lang} className="mt-[2px] text-[12px] text-muted">{ft(lang, 'scene.example')}</div>
          </div>
          <m.div className="grid h-[48px] shrink-0 place-items-center whitespace-nowrap rounded-full bg-[#FF6A2B] px-[18px] text-[15px] font-extrabold tracking-[-0.02em] text-[#14140F]" initial={still ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: RAIN + 1, type: 'spring', stiffness: 420, damping: 19 }}>
            Swiggy Instamart
          </m.div>
        </div>
      </m.div>
    </>
  );
}

'use client';

import { m } from 'framer-motion';
import { formatPaise } from '@/i18n';
import { ft, type LanguageCode } from '@/i18n/first-run';
import { Count } from './count';

// Example, in rupees: 3 people, 7 dinners, 300 a plate delivered against 80 cooked. Heights are to scale.
const DAYS = 7;
const ORDERED = 6300;
const COOKED = 1680;
const BUDGET = 5400;
const TALL = 290; // px for ORDERED
const px = (rupees: number) => (rupees / ORDERED) * TALL;
const BOX = TALL / DAYS;
const PLATE = px(COOKED) / DAYS;

const START = 0.8;
const EACH = 0.32;
const FALL = 0.3;
const DONE = START + (DAYS - 1) * EACH + FALL; // the last box lands, over the line
const GROW = DONE + 0.5;

/**
 * Seven dinners, day by day: takeaway boxes on the left, home plates on the right, against the
 * household's budget line. The seventh box breaks the line; what cooking saves then fills the gap.
 */
export function SavingsScene({ lang, still }: { lang: LanguageCode; still: boolean }) {
  /** Falls from just above the tower's full height, below the caption. */
  const drop = (d: number, each: number) => ({
    initial: still ? (false as const) : { y: -(TALL + 34 - (d + 1) * each), opacity: 0 },
    animate: { y: 0, opacity: 1 },
    transition: { delay: START + d * EACH, duration: FALL, ease: [0.5, 0, 0.9, 0.6] as const, opacity: { delay: START + d * EACH, duration: 0.1 } },
  });
  return (
    <>
      <div className="absolute inset-x-0 bottom-[78px]" style={{ height: TALL }}>
        {/* Ordering in. It wobbles when it goes over. */}
        <m.div className="absolute bottom-0 left-[8px] h-full w-[122px]" style={{ originY: 1 }} initial={false} animate={still ? { rotate: 0 } : { rotate: [0, -3, 2.4, -1.4, 0] }} transition={{ delay: DONE, duration: 0.6 }}>
          {Array.from({ length: DAYS }, (_, d) => (
            <m.div key={d} className="absolute inset-x-0" style={{ bottom: d * BOX, height: BOX - 2 }} {...drop(d, BOX)}>
              <div className="absolute inset-x-[4px] top-[8px] bottom-0 rounded-b-[11px] bg-[linear-gradient(100deg,#DDD1B7,#CABB9A_60%,#AE9E7C)]" />
              <div className="absolute inset-x-0 top-0 h-[10px] rounded-[5px] bg-[linear-gradient(#EDE4D0,#D3C6A8)]" />
              <div className="absolute top-[18px] left-1/2 h-[3px] w-[26px] -translate-x-1/2 rounded-full bg-ink/20" />
            </m.div>
          ))}
        </m.div>

        {/* Cooking at home: the same seven dinners. */}
        <div className="absolute right-[8px] bottom-0 h-full w-[122px]">
          {Array.from({ length: DAYS }, (_, d) => (
            <m.div key={d} className="absolute inset-x-0 rounded-[3px_3px_12px_12px] bg-[linear-gradient(90deg,#B9B4A4,#FFFDF8_30%,#E3DDCD_62%,#A9A493)]" style={{ bottom: d * PLATE, height: PLATE - 1.5 }} {...drop(d, PLATE)} />
          ))}
          {/* What stays with you. */}
          <m.div
            className="absolute inset-x-0 grid place-content-center z-[1] rounded-[20px] bg-cta text-center text-cta-ink"
            style={{ bottom: px(COOKED) + 5, height: px(ORDERED - COOKED) - 5, originY: 1 }}
            initial={still ? false : { scaleY: 0, opacity: 0 }}
            animate={{ scaleY: 1, opacity: 1 }}
            transition={{ delay: GROW, type: 'spring', stiffness: 120, damping: 15, opacity: { delay: GROW, duration: 0.05 } }}
          >
            {/* The budget line again, light on this block. */}
            <span className="absolute inset-x-0 h-[2px] bg-[repeating-linear-gradient(90deg,var(--color-cta-ink)_0_8px,transparent_8px_14px)]" style={{ bottom: px(BUDGET - COOKED) - 5 }} />
            <span lang={lang} className="text-[13px] font-semibold">{ft(lang, 'scene.keep')}</span>
            <span className="text-[31px] leading-[1.1] font-bold tracking-[-0.06em]"><Count to={ORDERED - COOKED} delay={GROW} duration={1.1} still={still} /></span>
          </m.div>
        </div>

        {/* The budget line. It flares when the boxes break it. */}
        <m.div className="absolute inset-x-0" style={{ bottom: px(BUDGET), originX: 0 }} initial={still ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.25, duration: 0.5, ease: [0.3, 0, 0.1, 1] }}>
          <div className="h-[2px] w-full bg-[repeating-linear-gradient(90deg,var(--color-ink)_0_8px,transparent_8px_14px)]" />
        </m.div>
        <m.div className="absolute left-1/2 z-10 w-[88px] rounded-[16px] bg-card py-[7px] text-center text-ink shadow-[0_6px_16px_rgb(9_24_18/0.2)]" style={{ bottom: px(BUDGET) + 1, x: '-50%', y: '50%' }} initial={still ? false : { scale: 0 }} animate={still ? { scale: 1 } : { scale: [0, 1, 1, 1.16, 1] }} transition={{ delay: 0.5, duration: DONE - 0.1, times: [0, 0.12, 0.86, 0.92, 1] }}>
          <span lang={lang} className="block text-[11px] leading-[14px] font-semibold">{ft(lang, 'scene.budget')}</span>
          <span className="block text-[17px] leading-[20px] font-bold tracking-[-0.04em]">{formatPaise(BUDGET * 100)}</span>
        </m.div>
      </div>

      {([['scene.ordering', ORDERED, 'left-0 text-ink'], ['scene.cooking', COOKED, 'right-0 text-cta']] as const).map(([key, rupees, side]) => (
        <div key={key} className={`absolute bottom-[26px] w-[138px] text-center ${side}`}>
          <span className="block text-[21px] leading-[24px] font-semibold tracking-[-0.04em]"><Count to={rupees} delay={START + FALL} duration={(DAYS - 1) * EACH} linear still={still} /></span>
          <span lang={lang} className="block text-[12px] leading-[17px] whitespace-nowrap text-muted">{ft(lang, key)}</span>
        </div>
      ))}
      <div lang={lang} className="absolute inset-x-0 bottom-0 text-center text-[12px] text-muted">{ft(lang, 'scene.note')}</div>
    </>
  );
}

'use client';

import { m } from 'framer-motion';
import { formatPaise } from '@/i18n';
import { ft, type LanguageCode } from '@/i18n/first-run';
import { Count } from './count';

/** Example prices, in rupees. No one store wins every item, but one wins the whole list. */
const STORES = [
  { name: 'Blinkit', band: 'var(--color-track)', ink: 'var(--color-ink)', prices: [189, 99, 26], total: 2310 },
  { name: 'Instamart', band: 'var(--color-cta)', ink: 'var(--color-cta-ink)', prices: [184, 96, 28], total: 2140 },
  { name: 'Zepto', band: 'var(--color-track)', ink: 'var(--color-ink)', prices: [192, 94, 31], total: 2268 },
] as const;
const ITEMS = ['scene.item.dal', 'scene.item.paneer', 'scene.item.tomato'] as const;
const BEST = 1;
const LOWEST = ITEMS.map((_, i) => Math.min(...STORES.map((s) => s.prices[i]!)));

// The bills fly in, hit each other, spread out, are compared line by line, then the cheapest steps forward.
const END = 4.6; // seconds; the times below are fractions of it
const TIMES = [0, 0.15, 0.2, 0.29, 0.8, 0.88];
const HIT = END * 0.15;
const LINE_AT = [1.6, 2.0, 2.4] as const;
const WIN = END * 0.84;
const MOVES = [
  { x: [-440, -30, -66, -115, -115, -112], y: [-60, 0, -10, 0, 0, 16], rotate: [-70, -4, -16, -3, -3, -9], scale: [1, 0.92, 0.9, 0.84, 0.84, 0.8] },
  { x: [0, 0, 0, 0, 0, 0], y: [520, 0, 26, 0, 0, -6], rotate: [24, 0, 3, 0, 0, 0], scale: [1, 0.92, 0.9, 0.84, 0.84, 1.12] },
  { x: [440, 30, 66, 115, 115, 112], y: [-60, 0, -10, 0, 0, 16], rotate: [70, 4, 16, 3, 3, 9], scale: [1, 0.92, 0.9, 0.84, 0.84, 0.8] },
] as const;

const W = 136;
const H = 250;
/** Torn off a till roll: a zigzag along the bottom edge. */
const TORN = `polygon(0 0, 100% 0, ${Array.from({ length: 17 }, (_, i) => `${100 - i * 6.25}% ${i % 2 ? '100%' : 'calc(100% - 7px)'}`).join(', ')})`;

const SPARKS = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2 + 0.2;
  const far = 120 + (i % 3) * 34;
  return { x: Math.cos(a) * far, y: Math.sin(a) * far, c: STORES[i % 3]!.band, s: 5 + (i % 3) * 3 };
});

/** Three stores' bills for the same list fly in from three sides, collide, and the cheapest wins. */
export function CartScene({ lang, still }: { lang: LanguageCode; still: boolean }) {
  return (
    <>
      {!still && (
        <div className="absolute top-[46%] left-1/2">
          <m.div className="absolute -top-10 -left-10 size-20 rounded-full border-2 border-ink" initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1, 5.4], opacity: [0, 0.9, 0] }} transition={{ delay: HIT - 0.02, duration: 0.65, times: [0, 0.08, 1], ease: 'easeOut' }} />
          {SPARKS.map((s, i) => (
            <m.span key={i} className="absolute rounded-full" style={{ width: s.s, height: s.s, background: s.c }} initial={{ opacity: 0 }} animate={{ x: [0, s.x], y: [0, s.y], scale: [1, 0.2], opacity: [1, 0] }} transition={{ delay: HIT, duration: 0.75, ease: [0.1, 0.8, 0.3, 1] }} />
          ))}
        </div>
      )}

      {STORES.map((s, k) => {
        const best = k === BEST;
        const mv = MOVES[k]!;
        return (
          <m.div
            key={s.name}
            className="absolute top-[46%] left-1/2 will-change-transform"
            style={{ width: W, height: H, marginLeft: -W / 2, marginTop: -H / 2, zIndex: best ? 3 : 2 }}
            initial={still ? false : { x: mv.x[0], y: mv.y[0], rotate: mv.rotate[0], scale: mv.scale[0] }}
            animate={{ x: [...mv.x], y: [...mv.y], rotate: [...mv.rotate], scale: [...mv.scale] }}
            transition={{ duration: END, times: TIMES, ease: ['easeIn', 'easeOut', [0.3, 0, 0.1, 1], 'linear', [0.3, 1.5, 0.5, 1]] }}
          >
            <div className="flex h-full flex-col bg-card text-ink" style={{ clipPath: TORN, borderRadius: '14px 14px 0 0' }}>
              <div className="grid h-[40px] shrink-0 place-items-center text-[16px] font-extrabold tracking-[-0.03em]" style={{ background: s.band, color: s.ink }}>{s.name}</div>
              <div className="px-[9px] pt-[7px]">
                {ITEMS.map((item, i) => {
                  const low = s.prices[i] === LOWEST[i];
                  return (
                    <div key={item} className="relative h-[37px] px-[6px] pt-[3px]">
                      {low && <m.span className="absolute inset-x-0 inset-y-px rounded-[9px] bg-cta" initial={still ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: LINE_AT[i]! + 0.22, duration: 0.25, ease: 'easeOut' }} style={{ originX: 0 }} />}
                      <span lang={lang} className={`relative block truncate text-[10.5px] leading-[14px] font-medium ${low ? 'turn-ink' : ''}`} style={low && !still ? { animationDelay: `${LINE_AT[i]! + 0.3}s` } : undefined}>{ft(lang, item)}</span>
                      <m.span className={`relative block text-[14px] leading-[17px] font-extrabold tabular-nums ${low ? 'turn-ink' : ''}`} style={low && !still ? { animationDelay: `${LINE_AT[i]! + 0.3}s` } : undefined} initial={still ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: LINE_AT[i]!, duration: 0.2 }}>{formatPaise(s.prices[i]! * 100)}</m.span>
                    </div>
                  );
                })}
              </div>
              <div lang={lang} className="px-[15px] pt-[2px] text-[10.5px] text-muted">{ft(lang, 'scene.more', { n: 31 })}</div>
              <div className="mx-[15px] mt-[7px] border-t border-dashed border-ink/40 pt-[6px] text-[24px] leading-none font-extrabold tracking-[-0.05em]">
                <Count to={s.total} delay={2.5} duration={0.9} still={still} />
              </div>
            </div>
            {/* The other two fade back into the page. */}
            {!best && <m.div className="absolute inset-0 bg-paper" style={{ clipPath: TORN }} initial={still ? false : { opacity: 0 }} animate={{ opacity: 0.58 }} transition={{ delay: WIN, duration: 0.35 }} />}
            {best && (
              <m.div
                lang={lang}
                className="absolute -top-[27px] left-1/2 rounded-full bg-cta px-[14px] py-[6px] text-[13px] leading-[18px] font-extrabold whitespace-nowrap text-cta-ink"
                style={{ x: '-50%' }}
                initial={still ? false : { scale: 2.6, opacity: 0, rotate: -18 }}
                animate={{ scale: 1, opacity: 1, rotate: -5 }}
                transition={{ delay: WIN + 0.15, type: 'spring', stiffness: 420, damping: 19, opacity: { delay: WIN + 0.15, duration: 0.08 } }}
              >
                {ft(lang, 'scene.cheapest')}
              </m.div>
            )}
          </m.div>
        );
      })}

      <m.div lang={lang} className="absolute inset-x-0 bottom-[26px] text-center text-[17px] font-semibold tracking-[-0.02em] text-cta" initial={still ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: WIN + 0.4, duration: 0.35 }}>
        {ft(lang, 'scene.less', { x: formatPaise((STORES[0].total - STORES[BEST].total) * 100) })}
      </m.div>
      <div lang={lang} className="absolute inset-x-0 bottom-0 text-center text-[12px] text-muted">{ft(lang, 'scene.example')}</div>
    </>
  );
}

'use client';

import { m } from 'framer-motion';
import Image from 'next/image';
import { ft, type LanguageCode } from '@/i18n/first-run';
import { GROCERY_PHOTOS } from '@/groceries/grocery-photos';
import palakPaneer from '@/photos/palak-paneer.webp';

/** The scene is 350 wide (features-screen.tsx): the dish in the middle of what it needs, the missing one below. */
const C = { x: 175, y: 162 };
const R = 124;
const PLATE = 150;
const ITEM = 54;
const CARD = { h: 80, photo: 56, pad: 12 };
const SCENE_H = 420;

const at = (deg: number) => ({ x: C.x + R * Math.cos((deg * Math.PI) / 180), y: C.y + R * Math.sin((deg * Math.PI) / 180) });
/** At home already, clockwise from the left. */
const HAVE = [
  { id: 'spinach', deg: 150 },
  { id: 'tomato', deg: 210 },
  { id: 'onion', deg: 270 },
  { id: 'garlic', deg: 330 },
  { id: 'green-chilli', deg: 390 },
] as const;
const MISSING = 'paneer';
const GAP = at(90);

/** Seconds. */
const ITEMS = 0.3;
const TICK = 0.6;
const STEP = 0.1;
const ASK = TICK + STEP * HAVE.length + 0.15;
const TAP = ASK + 0.75;
const FLY = TAP + 0.2;
const FULL = FLY + 0.42;

const Tick = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M4 12.5 9.5 18 20 6.5" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Photo = ({ id, size }: { id: string; size: number }) => (
  // eslint-disable-next-line @next/next/no-img-element -- already the size it is shown at
  <img src={GROCERY_PHOTOS[id]!.src} alt="" width={size} height={size} draggable={false} className="block rounded-full" style={{ width: size, height: size }} />
);

/**
 * Cook at home, buy only what's missing: the dish waits, pale, inside a ring of what it needs. All but
 * the paneer is at home. A tap buys it on Instamart, it takes its place, and the dish comes to life.
 * Without motion the scene stops at the question, which says the most as a picture.
 */
export function CookScene({ lang, still }: { lang: LanguageCode; still: boolean }) {
  return (
    <>
      {/* The ring: an arc through what's at home, closed when the last one arrives. */}
      <svg width="350" height={SCENE_H} viewBox={`0 0 350 ${SCENE_H}`} fill="none" className="absolute inset-0" aria-hidden="true">
        <circle cx={C.x} cy={C.y} r={R} stroke="var(--color-ink)" strokeOpacity="0.16" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />
        <m.path d={arc(150, 390)} stroke="var(--color-coriander)" strokeWidth="4" strokeLinecap="round" initial={still ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ delay: TICK, duration: STEP * HAVE.length, ease: 'linear', opacity: { delay: TICK, duration: 0.01 } }} />
        {!still && <m.path d={arc(30, 150)} stroke="var(--color-coriander)" strokeWidth="4" strokeLinecap="round" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ delay: FULL - 0.05, duration: 0.25, opacity: { delay: FULL - 0.05, duration: 0.01 } }} />}
      </svg>

      {/* The dish: pale until everything is there. */}
      <m.div className="absolute" style={{ left: C.x - PLATE / 2, top: C.y - PLATE / 2, width: PLATE, height: PLATE }} initial={still ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.1, type: 'spring', stiffness: 180, damping: 18 }}>
        {!still && (
          <>
            <m.span className="absolute inset-0 rounded-full border-2 border-coriander" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.9, 0], scale: [0.95, 1.05, 1.7] }} transition={{ delay: FULL + 0.1, duration: 0.6, times: [0, 0.15, 1], ease: 'easeOut' }} />
            {[-26, 0, 26].map((x, i) => (
              <m.span key={x} className="absolute top-[34px] left-1/2 h-[54px] w-[13px] rounded-full bg-[radial-gradient(closest-side,rgb(255_255_255/0.6),transparent)]" style={{ marginLeft: x - 6 }} initial={{ opacity: 0 }} animate={{ opacity: [0, 0.75, 0], y: [8, -26, -62], scaleX: [0.8, 1.5, 2.2] }} transition={{ delay: FULL + 0.25 + i * 0.15, duration: 1.2, repeat: 1, ease: 'easeOut' }} />
            ))}
          </>
        )}
        <m.div className="size-full" initial={false} animate={still ? {} : { scale: [1, 1.12, 1] }} transition={{ delay: FULL + 0.1, duration: 0.45 }}>
          <Image src={palakPaneer} alt="" sizes="200px" className="absolute inset-0 size-full opacity-65 grayscale" draggable={false} loading="eager" />
          {!still && (
            <m.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: FULL + 0.1, duration: 0.35 }}>
              <Image src={palakPaneer} alt="" sizes="200px" className="size-full" draggable={false} loading="eager" />
            </m.div>
          )}
        </m.div>
      </m.div>

      {/* What's at home. */}
      {HAVE.map((h, i) => {
        const p = at(h.deg);
        return (
          <m.div key={h.id} className="absolute" style={{ left: p.x - ITEM / 2, top: p.y - ITEM / 2 }} initial={still ? false : { x: (C.x - p.x) * 0.7, y: (C.y - p.y) * 0.7, scale: 0, opacity: 0 }} animate={{ x: 0, y: 0, scale: 1, opacity: 1 }} transition={{ delay: ITEMS + i * 0.04, type: 'spring', stiffness: 230, damping: 17 }}>
            <div className="rounded-full ring-[5px] ring-paper"><Photo id={h.id} size={ITEM} /></div>
            <m.span className="absolute -right-[5px] -bottom-[3px] grid size-[23px] place-items-center rounded-full bg-coriander text-coriander-ink ring-[3px] ring-paper" initial={still ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ delay: TICK + i * STEP, type: 'spring', stiffness: 520, damping: 19 }}>
              <Tick size={13} />
            </m.span>
          </m.div>
        );
      })}

      {/* The gap. */}
      <div className="absolute" style={{ left: GAP.x - ITEM / 2, top: GAP.y - ITEM / 2, width: ITEM, height: ITEM }}>
        <m.div className="absolute inset-0 grid place-items-center rounded-full border-[3px] border-dashed border-[#FF6A2B] bg-paper text-[24px] font-extrabold text-[#FF6A2B] ring-[5px] ring-paper" initial={still ? false : { scale: 0 }} animate={still ? { scale: 1 } : { scale: [0, 1, 1, 1.16, 1, 1.16, 1] }} transition={{ delay: ITEMS + 0.2, duration: ASK - ITEMS + 0.4, times: [0, 0.15, 0.62, 0.72, 0.81, 0.91, 1] }}>
          ?
        </m.div>
      </div>

      {/* The missing one, and where to get it. */}
      <m.div className="absolute inset-x-0 bottom-0 flex items-center gap-3 rounded-[40px] bg-[#222220] text-left" style={{ height: CARD.h, padding: CARD.pad }} initial={still ? false : { y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: ASK, type: 'spring', stiffness: 260, damping: 22 }}>
        <Photo id={MISSING} size={CARD.photo} />
        <div lang={lang} className="min-w-0 flex-1">
          <div className="truncate text-[17px] leading-[22px] font-bold tracking-[-0.02em]">{ft(lang, 'scene.item.paneer')}</div>
          <div className="relative text-[13px] leading-[17px]">
            <m.div className="text-muted" initial={false} animate={still ? {} : { opacity: [1, 0] }} transition={{ delay: FLY, duration: 0.2 }}>{ft(lang, 'scene.missing')}</m.div>
            {!still && <m.div className="absolute top-0 left-0 w-[210px] font-semibold text-coriander" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: FULL, duration: 0.25 }}>{ft(lang, 'scene.from')}</m.div>}
          </div>
        </div>
        <div className="relative h-[56px] shrink-0">
          <m.div lang={lang} className={`grid h-full place-items-center rounded-full bg-[#FF6A2B] font-extrabold tracking-[-0.02em] whitespace-nowrap text-[#14140F] ${lang === 'ta' ? 'px-[12px] text-[12px]' : 'px-[16px] text-[14.5px]'}`} initial={false} animate={still ? {} : { scale: [1, 0.92, 1, 0.5], opacity: [1, 1, 1, 0] }} transition={{ delay: TAP, duration: FULL - TAP, times: [0, 0.14, 0.32, 1] }}>
            {ft(lang, 'scene.buy')}
          </m.div>
          {!still && (
            <>
              <m.span className="absolute top-0 right-0 grid size-[56px] place-items-center rounded-full bg-coriander text-coriander-ink" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: FULL - 0.1, type: 'spring', stiffness: 420, damping: 18 }}>
                <Tick size={26} />
              </m.span>
              <m.span className="absolute top-1/2 left-1/2 -mt-[24px] -ml-[24px] size-[48px] rounded-full border-2 border-white bg-white/45" initial={{ opacity: 0, scale: 1.6 }} animate={{ opacity: [0, 1, 1, 0], scale: [1.6, 0.85, 0.85, 1.5] }} transition={{ delay: TAP - 0.25, duration: 0.6, times: [0, 0.42, 0.6, 1] }} />
            </>
          )}
        </div>
      </m.div>

      {/* It leaves the card and fills the gap. */}
      {!still && (
        <m.div
          className="absolute top-0 left-0 rounded-full ring-[5px] ring-paper"
          initial={{ x: CARD.pad, y: SCENE_H - CARD.h + CARD.pad, opacity: 0 }}
          animate={{ x: [CARD.pad, 74, GAP.x - CARD.photo / 2], y: [SCENE_H - CARD.h + CARD.pad, GAP.y - 60, GAP.y - CARD.photo / 2], rotate: [0, -20, 0], scale: [1, 1.25, 1], opacity: 1 }}
          transition={{ delay: FLY, duration: FULL - FLY, times: [0, 0.55, 1], ease: ['easeOut', 'easeIn'], opacity: { delay: FLY, duration: 0.01 } }}
        >
          <Photo id={MISSING} size={CARD.photo} />
          <m.span className="absolute -right-[5px] -bottom-[3px] grid size-[23px] place-items-center rounded-full bg-coriander text-coriander-ink ring-[3px] ring-paper" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: FULL + 0.1, type: 'spring', stiffness: 520, damping: 19 }}>
            <Tick size={13} />
          </m.span>
        </m.div>
      )}
    </>
  );
}

/** A piece of the ring, clockwise between two angles. */
function arc(from: number, to: number) {
  const a = at(from);
  const b = at(to);
  return `M${a.x} ${a.y}A${R} ${R} 0 ${to - from > 180 ? 1 : 0} 1 ${b.x} ${b.y}`;
}

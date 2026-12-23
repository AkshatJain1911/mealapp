'use client';

import { m } from 'framer-motion';
import Image from 'next/image';
import { ft, type LanguageCode } from '@/i18n/first-run';
import { GROCERY_PHOTOS } from '@/groceries/grocery-photos';
import palakPaneer from '@/photos/palak-paneer.webp';
import { Count } from './count';

/** The scene is 350 wide (features-screen.tsx). The dish on top, the cart under it, the order at the bottom. */
const PLATE = 148;
const DISH = { x: 175, y: PLATE / 2 };
const CART = { x: 47, y: 204, w: 256, h: 146 };
const ITEM = 38;

/**
 * What palak paneer needs. `x`, `y`: its place in the cart, in the cart's own coordinates (centre of
 * the photo); `out`: how far to the side it bursts from the plate. The bottom row falls first.
 */
const NEEDS = [
  { id: 'spinach', x: 84, y: 79, r: -8, out: -120 },
  { id: 'tomato', x: 121, y: 78, r: 6, out: -40 },
  { id: 'onion', x: 158, y: 80, r: -5, out: 50 },
  { id: 'paneer', x: 194, y: 77, r: 9, out: 126 },
  { id: 'garlic', x: 71, y: 41, r: 7, out: -96 },
  { id: 'green-chilli', x: 106, y: 34, r: -10, out: -66 },
  { id: 'spinach', x: 141, y: 38, r: 5, out: 16 },
  { id: 'paneer', x: 176, y: 32, r: -7, out: 84 },
  { id: 'ginger', x: 210, y: 40, r: 8, out: 112 },
] as const;
const COUNT = new Set(NEEDS.map((n) => n.id)).size;
/** An example, in rupees. */
const TOTAL = 286;

/** Seconds: the finger taps the dish, the ingredients fall, the order button lights up and is tapped. */
const TAP = 1.35;
const FALL = TAP + 0.3;
const GAP = 0.13;
const DROP = 0.85;
const FULL = FALL + GAP * (NEEDS.length - 1) + DROP;
const BUY = FULL + 1.05;

/** Tap a dish; what it needs falls into the cart; buy it on Instamart. */
export function CartScene({ lang, still }: { lang: LanguageCode; still: boolean }) {
  return (
    <>
      {/* The dish. */}
      <m.div className="absolute top-0" style={{ left: DISH.x - PLATE / 2, width: PLATE, height: PLATE }} initial={still ? false : { scale: 0.5, opacity: 0, rotate: -40 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ delay: 0.1, type: 'spring', stiffness: 170, damping: 17 }}>
        {!still && [0, 0.16].map((d) => (
          <m.span key={d} className="absolute inset-0 rounded-full border-2 border-coriander" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: [0, 0.8, 0], scale: [0.95, 1.05, 1.45] }} transition={{ delay: TAP + 0.12 + d, duration: 0.7, times: [0, 0.15, 1], ease: 'easeOut' }} />
        ))}
        <m.div className="size-full" initial={false} animate={still ? {} : { scale: [1, 0.88, 1.07, 1] }} transition={{ delay: TAP, duration: 0.5, times: [0, 0.35, 0.7, 1] }}>
          <Image src={palakPaneer} alt="" sizes="200px" className="size-full drop-shadow-[0_14px_22px_rgb(0_0_0/0.6)]" draggable={false} loading="eager" />
        </m.div>
      </m.div>
      <m.div lang={lang} className="absolute inset-x-0 top-[156px] text-center text-[20px] leading-[24px] font-bold tracking-[-0.03em]" initial={still ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.3 }}>
        {ft(lang, 'scene.dish.4')}
      </m.div>

      {/* The cart rolls in, and dips as things land in it. */}
      <m.div className="absolute" style={{ left: CART.x, top: CART.y, width: CART.w, height: CART.h }} initial={still ? false : { x: -330 }} animate={{ x: 0 }} transition={{ delay: 0.35, duration: 0.85, ease: [0.2, 0.8, 0.3, 1] }}>
        <m.div className="size-full" initial={false} animate={still ? {} : { y: [0, 0, 4, 1, 4, 1, 4, 0] }} transition={{ delay: FALL + DROP - 0.1, duration: GAP * NEEDS.length + 0.25, ease: 'easeInOut' }}>
          <CartBack />
          {NEEDS.map((n, i) => {
            const from = { x: DISH.x - CART.x, y: DISH.y - CART.y };
            return (
              <m.div
                key={i}
                className="absolute"
                style={{ left: -ITEM / 2, top: -ITEM / 2 }}
                initial={still ? false : { x: from.x, y: from.y, scale: 0.2, opacity: 0 }}
                // Out of the plate and up, then down into the cart, with a small bounce.
                animate={{ x: [from.x, from.x + n.out, n.x, n.x, n.x], y: [from.y, from.y - 34, n.y, n.y - 7, n.y], scale: [0.2, 1.15, 1, 1, 1], rotate: [0, n.out / 3, n.r, n.r, n.r], opacity: 1 }}
                transition={{ delay: FALL + i * GAP, duration: DROP, times: [0, 0.36, 0.8, 0.9, 1], ease: ['easeOut', 'easeIn', 'easeOut', 'easeIn'], opacity: { delay: FALL + i * GAP, duration: 0.05 } }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- already the size it is shown at */}
                <img src={GROCERY_PHOTOS[n.id]!.src} alt="" width={ITEM} height={ITEM} draggable={false} className="block rounded-[13px] shadow-[0_0_0_1.5px_var(--color-paper)]" style={{ width: ITEM, height: ITEM }} />
              </m.div>
            );
          })}
          <CartFront still={still} />
          <m.span className="absolute top-[14px] -right-[10px] grid h-[30px] min-w-[30px] place-items-center rounded-full bg-coriander px-2 text-[15px] font-extrabold tabular-nums text-coriander-ink ring-4 ring-paper" initial={still ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ delay: FULL, type: 'spring', stiffness: 480, damping: 18 }}>
            {COUNT}
          </m.span>
        </m.div>
      </m.div>

      {/* Bought on Instamart. */}
      <m.div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 rounded-[32px] bg-bar py-[7px] pr-[7px] pl-[20px] text-left" initial={still ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 0.35 }}>
        <div className="min-w-0">
          <div className="text-[21px] leading-[1.15] font-extrabold tracking-[-0.03em]"><Count to={TOTAL} delay={FALL + DROP * 0.8} duration={GAP * NEEDS.length} still={still} /></div>
          <div lang={lang} className="mt-px text-[12px] leading-[14px] text-muted">{ft(lang, 'scene.example')}</div>
        </div>
        <m.div
          lang={lang}
          className="relative grid h-[50px] shrink-0 place-items-center rounded-full bg-[#FF6A2B] px-[18px] text-[15px] font-extrabold tracking-[-0.02em] whitespace-nowrap text-[#14140F]"
          initial={still ? false : { opacity: 0.3 }}
          animate={still ? { opacity: 1 } : { opacity: [0.3, 1, 1, 1, 1], scale: [1, 1.05, 1, 0.93, 1] }}
          transition={{ delay: FULL + 0.1, duration: BUY - FULL + 0.3, times: [0, 0.2, 0.62, 0.78, 1] }}
        >
          {ft(lang, 'scene.buy')}
          {!still && <Touch at={BUY - 0.25} />}
        </m.div>
      </m.div>

      {!still && (
        <div className="absolute" style={{ left: DISH.x + 18, top: DISH.y + 22 }}>
          <Touch at={TAP - 0.28} big />
        </div>
      )}
    </>
  );
}

/** A fingertip pressing and letting go, so it reads as something you do. */
function Touch({ at, big }: { at: number; big?: boolean }) {
  const size = big ? 58 : 42;
  return (
    <m.span
      className="absolute top-1/2 left-1/2 rounded-full border-2 border-white bg-white/45 shadow-[0_4px_14px_rgb(0_0_0/0.4)]"
      style={{ width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 }}
      initial={{ opacity: 0, scale: 1.6 }}
      animate={{ opacity: [0, 1, 1, 0], scale: [1.6, 0.85, 0.85, 1.5] }}
      transition={{ delay: at, duration: 0.7, times: [0, 0.4, 0.6, 1] }}
    />
  );
}

const STEEL = '#D8D7CF';
const svg = { viewBox: `0 0 ${CART.w} ${CART.h}`, width: CART.w, height: CART.h, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round', className: 'absolute inset-0 overflow-visible' } as const;

/** The far side of the cart, behind the food. */
function CartBack() {
  return (
    <svg {...svg} aria-hidden="true">
      <path d="M50 30H234L213 104H68Z" fill="#1C1C19" />
      <path d="M58 42H228M80 32 90 102M112 32 118 102M144 32V102M176 32 170 102M208 32 198 102" stroke={STEEL} strokeOpacity="0.22" strokeWidth="1.5" />
    </svg>
  );
}

/** The near side: handle, rim, wires, the frame under it and the wheels. */
function CartFront({ still }: { still: boolean }) {
  return (
    <svg {...svg} aria-hidden="true">
      <ellipse cx="142" cy="145" rx="92" ry="4" fill="#000" fillOpacity="0.55" />
      {/* Frame: from the handle, down the back, along the floor. */}
      <path d="M22 10H30Q36 10 38 16L66 104 58 118Q55 124 62 124H212" stroke={STEEL} strokeWidth="5" />
      <path d="M206 104 212 124" stroke={STEEL} strokeWidth="4" />
      {/* Wires. */}
      <path d="M53 47H229M58 66H223M63 85H218" stroke={STEEL} strokeOpacity="0.8" strokeWidth="1.8" />
      <path d="M66 30 79 104M89 30 98 104M112 30 117 104M135 30 136 104M158 30 155 104M181 30 174 104M204 30 193 104" stroke={STEEL} strokeOpacity="0.8" strokeWidth="1.8" />
      <path d="M234 30 213 104H66" stroke={STEEL} strokeWidth="4.5" />
      {/* Rim and grip, in the app's green. */}
      <path d="M43 30H236" stroke="#CDF56A" strokeWidth="8" />
      <path d="M6 10H26" stroke="#CDF56A" strokeWidth="11" />
      {[78, 198].map((x) => (
        <g key={x}>
          <circle cx={x} cy="133" r="11" fill="#14140F" stroke={STEEL} strokeWidth="4" />
          <m.g initial={still ? false : { rotate: -620 }} animate={{ rotate: 0 }} transition={{ delay: 0.35, duration: 0.85, ease: [0.2, 0.8, 0.3, 1] }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
            <path d={`M${x - 6} 133H${x + 6}M${x} 127V139`} stroke={STEEL} strokeWidth="2" />
          </m.g>
        </g>
      ))}
    </svg>
  );
}

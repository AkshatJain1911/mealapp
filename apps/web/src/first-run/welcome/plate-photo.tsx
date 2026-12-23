'use client';

import { m, useReducedMotion } from 'framer-motion';
import Image from 'next/image';
import { useCallback, useState } from 'react';
import thali from './thali.webp';

export type PlateStage = 'splash' | 'welcome' | 'gone';

const STAGES = {
  waiting: { opacity: 0, scale: 0.42, y: '9vh', rotate: -80 },
  splash: { opacity: 1, scale: 0.6, y: '9vh', rotate: 0 },
  welcome: { opacity: 1, scale: 1, y: '0vh', rotate: 0 },
  gone: { opacity: 0, scale: 1.18, y: '-3vh', rotate: 24 },
} as const;

/**
 * The photographed thali behind the logo and the welcome screen: one picture throughout, so the logo
 * screen flows into the welcome screen without a cut. The photo is a round scene that fades out at
 * the rim, on a background of the page colour, so it can turn with no visible edge.
 */
export function PlatePhoto({ stage, turn, quick }: { stage: PlateStage; /** Quarter turns so far; it springs to each new one. */ turn: number; quick: boolean }) {
  const reduce = useReducedMotion() ?? false;
  const [ready, setReady] = useState(false);
  // From cache, the picture can finish before React attaches onLoad.
  const check = useCallback((el: HTMLImageElement | null) => { if (el?.complete && el.naturalWidth > 0) setReady(true); }, []);
  const at = STAGES[ready || stage === 'gone' ? stage : 'waiting'];
  return (
    // Centred in the space above the headline, whatever the phone's height.
    <div
      className="pointer-events-none absolute left-1/2"
      aria-hidden="true"
      style={{ '--d': 'min(140vw, 602px, calc(var(--vvh, 100dvh) * 0.72))', width: 'var(--d)', height: 'var(--d)', marginLeft: 'calc(var(--d) / -2)', top: 'calc(var(--vvh, 100dvh) * 0.325 - var(--d) / 2)' } as React.CSSProperties}
    >
      <m.div
        className="size-full will-change-transform"
        initial={quick ? false : STAGES.waiting}
        animate={reduce ? { ...at, rotate: 0 } : at}
        transition={stage === 'splash' ? { duration: 1.5, ease: [0.16, 0.9, 0.2, 1], opacity: { duration: 0.6 } } : stage === 'gone' ? { duration: 0.45, ease: 'easeIn' } : { duration: 1, ease: [0.6, 0, 0.15, 1] }}
      >
        <m.div className="size-full" initial={false} animate={{ rotate: reduce ? 0 : turn * 45 }} transition={{ type: 'spring', stiffness: 55, damping: 13, mass: 1.1 }}>
          <div className={`size-full ${stage === 'gone' ? '' : 'plate-turn'}`}>
            <Image ref={check} src={thali} alt="" preload fetchPriority="high" sizes="(max-width: 430px) 140vw, 602px" onLoad={() => setReady(true)} className="size-full select-none" draggable={false} />
          </div>
        </m.div>
      </m.div>
    </div>
  );
}

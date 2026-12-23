'use client';

import { savedLanguage } from '@/first-run/storage';
import { translate } from '@/i18n';
import { food } from '../plate';

/** x, y and radius on a 100-unit plate, as in plate.ts; colour, fleck, ring. In the order they land. */
const FOODS: readonly [x: number, y: number, r: number, color: string, fleck: string, ring: boolean][] = [
  [38, 67, 19, '#FBF9F1', '#E6E1D0', false],
  [33, 31, 16, '#EDB72F', '#B23B22', true],
  [67, 31, 16, '#5E8C3E', '#EBC966', true],
  [77, 58, 10, '#FFFFFF', '#FFFFFF', true],
  [64, 79, 5.5, '#E4553A', '#E4553A', false],
  [72, 76, 5, '#A9CF8E', '#A9CF8E', false],
];
const STEPS = ['planning.meals', 'planning.budget', 'planning.groceries', 'planning.almost'] as const;

/** How long the loader stays: the bar fills over it, and it ends with the thali full. A saved plan skips it. */
export const LOADER_MS = 9000;

/**
 * Shown while a week is planned: a thali filling up, over a bar with what is happening written on it. Planning blocks the main thread on a slow phone,
 * so it moves with CSS transform and opacity only, which keep running (see .pl-* in globals.css).
 */
export function PlanningLoader() {
  const lang = savedLanguage();
  return (
    <div lang={lang} role="status" className="mx-auto flex h-full max-w-[430px] flex-col items-center justify-center px-6 pb-10 text-center text-[#14140F]">
      <div aria-hidden="true" className="relative size-[176px] rounded-full bg-[#14140F]">
        <span className="absolute inset-[7px] rounded-full border-2 border-[#3A3A31]" />
        {FOODS.map(([x, y, r, color, fleck, ring], i) => (
          <span
            key={i}
            className="pl-food absolute box-border rounded-full"
            style={{
              left: `${x - r}%`, top: `${y - r}%`, width: `${2 * r}%`, height: `${2 * r}%`,
              background: food(color, fleck), border: ring ? '4px solid #F6F3EA' : undefined, animationDelay: `${i * 0.22}s`,
            }}
          />
        ))}
      </div>
      <p className="mt-9 mb-0 text-[24px] leading-[1.3] font-extrabold tracking-[-0.7px]">{translate(lang, 'planning.title')}</p>
      <div aria-hidden="true" className="relative mt-7 grid h-[52px] w-full place-items-center overflow-hidden rounded-full bg-white text-[15px] leading-[1.3] font-bold">
        <span className="pl-bar absolute inset-0 origin-left bg-[#B8E0A8]" style={{ animationDuration: `${LOADER_MS}ms` }} />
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

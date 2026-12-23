'use client';

import Image from 'next/image';
import { memo, useEffect, useRef, useState } from 'react';
import { formatPaise } from '@/i18n';
import { useI18n } from '@/i18n/use-i18n';
import palakPaneer from '@/photos/palak-paneer.webp';
import { Label, StepForm, type StepProps } from './ui';

const RUPEE = 100; // paise
const BUDGET = { min: 800 * RUPEE, max: 3500 * RUPEE, step: 50 * RUPEE } as const;
const DEFAULT_BUDGET_PAISE = 1800 * RUPEE;
const PRESETS = [1200 * RUPEE, DEFAULT_BUDGET_PAISE, 2500 * RUPEE];
/** Rough costs of one meal for one person, for the comparison only: the intro's figures (delivery is 200 to 400 rupees, home 60 to 100). */
const DELIVERED_MEAL_PAISE = 300 * RUPEE;
const HOME_MEAL_PAISE = 80 * RUPEE;
const DOTS = Math.round(BUDGET.max / HOME_MEAL_PAISE);

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The slider travels to the suggested amount by itself, which shows that it moves; the amount and the
 * meals count along. `paise` is the answer all along, `shown` only what is drawn on the way there.
 */
export function BudgetStep({ draft, onAnswer, submitLabel }: StepProps) {
  const { t, people } = useI18n();
  const [paise, setPaise] = useState(draft.budget_per_person_weekly_paise ?? DEFAULT_BUDGET_PAISE);
  const [shown, setShown] = useState(() => (calm() ? paise : BUDGET.min));
  const frame = useRef(0);
  const size = draft.members?.length ?? 1;
  const moving = shown !== paise;

  const glide = (from: number, to: number, ms: number, delay = 0) => {
    cancelAnimationFrame(frame.current);
    const start = performance.now() + delay;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / (calm() ? 1 : ms)));
      const eased = p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;
      setShown(p === 1 ? to : Math.round((from + (to - from) * eased) / (10 * RUPEE)) * 10 * RUPEE);
      if (p < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };
  const first = useRef(paise);
  useEffect(() => {
    if (!calm()) glide(BUDGET.min, first.current, 1500, 450);
    return () => cancelAnimationFrame(frame.current);
  }, []);

  const drag = (value: number) => {
    cancelAnimationFrame(frame.current);
    const v = Math.round(value / BUDGET.step) * BUDGET.step;
    setPaise(v);
    setShown(v);
  };
  const pick = (value: number) => {
    setPaise(value);
    glide(shown, value, 600);
  };

  return (
    <StepForm title={t('budget.title')} body={t('budget.body')} submitLabel={submitLabel} onSubmit={() => onAnswer({ ...draft, budget_per_person_weekly_paise: paise })}>
      <div className="glass tile-in rounded-[1.75rem] p-4">
        <div className="text-center">
          <Label>{t('budget.per_person')}</Label>
          <p className="mt-1.5 text-[2.75rem] font-semibold leading-none tracking-[-0.05em] tabular-nums">{formatPaise(shown)}</p>
        </div>
        <input
          type="range" min={BUDGET.min} max={BUDGET.max} step={moving ? 10 * RUPEE : BUDGET.step} value={shown}
          onChange={(e) => drag(Number(e.target.value))}
          aria-label={t('budget.slider')} aria-valuetext={formatPaise(paise)}
          data-landed={!moving || undefined}
          className="budget-range mt-2" style={{ '--fill': `${((shown - BUDGET.min) / (BUDGET.max - BUDGET.min)) * 100}%` } as React.CSSProperties}
        />
        <fieldset className="mt-1">
          <legend className="sr-only">{t('budget.presets')}</legend>
          <div className="grid grid-cols-3 gap-2">
            {PRESETS.map((p) => (
              <button key={p} type="button" aria-pressed={p === paise} onClick={() => pick(p)} className="h-11 rounded-full bg-ink/10 text-sm font-semibold tabular-nums transition active:scale-95 aria-pressed:bg-ink aria-pressed:text-paper">
                {formatPaise(p)}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-ink/10 pt-3">
          <span className="text-sm text-muted">{t('budget.household', { people: people(size) })}</span>
          <span className="text-lg font-semibold leading-tight tracking-[-0.03em] tabular-nums">{formatPaise(shown * size)}</span>
        </div>
      </div>

      {/* The same money, ordered in and cooked at home (decision 4: always against ordering in). */}
      <section style={{ '--i': 2 } as React.CSSProperties} className="tile-in mt-5">
        <h2 className="text-[0.9375rem] font-semibold tracking-[-0.02em]">{t('budget.gets')}</h2>
        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          <Meals n={Math.round(shown / DELIVERED_MEAL_PAISE)} label={t('budget.ordered')} />
          <Meals n={Math.round(shown / HOME_MEAL_PAISE)} label={t('budget.cooked')} home />
        </div>
        <p className="mt-2.5 text-xs leading-snug text-muted">{t('budget.meals.hint', { x: formatPaise(DELIVERED_MEAL_PAISE), y: formatPaise(HOME_MEAL_PAISE) })}</p>
      </section>
    </StepForm>
  );
}

/** How many meals the money buys: a number, and a dot for each on the same board for both ways. Drawn again only when `n` changes, not on every frame of the slider's travel. */
const Meals = memo(function Meals({ n, label, home = false }: { n: number; label: string; home?: boolean }) {
  return (
    <div className="glass flex flex-col rounded-3xl p-3.5">
      <div className="flex h-10 items-center justify-between">
        <span className={`text-[2rem] font-semibold leading-none tracking-[-0.05em] tabular-nums ${home ? 'text-coriander' : 'text-[#FF8A62]'}`}>{n}</span>
        {home ? (
          <Image src={palakPaneer} alt="" sizes="44px" className="size-10 rounded-full" draggable={false} loading="eager" />
        ) : (
          <span aria-hidden className="relative block h-7 w-10">
            <span className="absolute inset-x-[2px] top-[5px] bottom-0 rounded-b-lg bg-[linear-gradient(100deg,#FF7B4D,#E2431C_60%,#A92C0E)]" />
            <span className="absolute inset-x-0 top-0 h-[7px] rounded bg-[linear-gradient(#FFB394,#F2643A)]" />
          </span>
        )}
      </div>
      <p className="mt-1 mb-3 text-[0.8125rem] leading-snug font-medium">{label}</p>
      <div aria-hidden className="mt-auto grid grid-cols-11 gap-[3px]">
        {Array.from({ length: DOTS }, (_, i) => (
          <span key={i} className="aspect-square rounded-full bg-ink/12">
            <span className={`block size-full rounded-full transition duration-300 ease-[cubic-bezier(0.3,1.8,0.5,1)] motion-reduce:transition-none ${home ? 'bg-coriander' : 'bg-[#FF7B4D]'} ${i < n ? '' : 'scale-0 opacity-0'}`} />
          </span>
        ))}
      </div>
    </div>
  );
});

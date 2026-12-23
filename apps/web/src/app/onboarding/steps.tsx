'use client';

import Image, { type StaticImageData } from 'next/image';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ALL_WEEKDAYS, CUISINE_CHOICES, GOALS, type CuisineChoice, type Diet, type Goal, type MealSlot, type OnboardingDraft, type OnboardingStepId, type PortionSize, type Weekday } from '@mealapp/core';
import thali from '@/first-run/welcome/thali.webp';
import { useI18n } from '@/i18n/use-i18n';
import chickenCurry from '@/photos/chicken-curry.webp';
import dhokla from '@/photos/dhokla.webp';
import dosa from '@/photos/dosa.webp';
import eggCurry from '@/photos/egg-curry.webp';
import khichdi from '@/photos/khichdi.webp';
import luchi from '@/photos/luchi.webp';
import palakPaneer from '@/photos/palak-paneer.webp';
import paratha from '@/photos/paratha.webp';
import pavBhaji from '@/photos/pav-bhaji.webp';
import poha from '@/photos/poha.webp';
import samosaChai from '@/photos/samosa-chai.webp';
import { SLOTS } from './draft-store';
import { BudgetStep } from './budget-step';
import { Choice, Icon, StepForm, Tile, choiceCard, type StepProps } from './ui';

/** Pictures for the choices. Everyone sees the cuisines, vegetarians too: no meat, fish or egg there. */
const DIET_PHOTOS: Readonly<Record<Diet, StaticImageData>> = { veg: palakPaneer, egg: eggCurry, nonveg: chickenCurry };
const CUISINE_PHOTOS: Readonly<Record<CuisineChoice, StaticImageData>> = {
  north_indian: paratha, punjabi: palakPaneer, south_indian: dosa, maharashtrian: pavBhaji, gujarati: dhokla, bengali: luchi,
};
const SLOT_PHOTOS: Readonly<Record<MealSlot, StaticImageData>> = { breakfast: poha, lunch: thali, snack: samosaChai, dinner: khichdi };

const toggle = <T,>(list: readonly T[], x: T, order: readonly T[]): T[] =>
  order.filter((o) => (o === x ? !list.includes(o) : list.includes(o)));

// ─── Goals ──────────────────────────────────────────────────────────────────────────────────────

function GoalsStep({ draft, onAnswer, submitLabel }: StepProps) {
  const { t } = useI18n();
  const [goals, setGoals] = useState<Goal[]>(draft.goals ?? []);
  return (
    <StepForm title={t('goals.title')} body={t('goals.body')} valid={goals.length > 0} submitLabel={submitLabel} onSubmit={() => onAnswer({ ...draft, goals })}>
      <fieldset className="grid grid-cols-2 gap-2.5">
        <legend className="sr-only">{t('goals.title')}</legend>
        {GOALS.map((g, i) => (
          <Tile key={g} i={i} icon={g} wide={i === GOALS.length - 1} type="checkbox" name="goals" label={t(`goals.${g}`)} hint={t(`goals.${g}.hint`)} checked={goals.includes(g)} onChange={() => setGoals(toggle(goals, g, GOALS))} />
        ))}
      </fieldset>
    </StepForm>
  );
}

// ─── Household ──────────────────────────────────────────────────────────────────────────────────

const SIZES: readonly PortionSize[] = ['small', 'medium', 'large'];
const MAX_PEOPLE = 12;
/** How big each portion's plate is drawn. */
const PLATE_SCALE: Readonly<Record<PortionSize, number>> = { small: 0.72, medium: 0.86, large: 1 };

/** What each seat is served. No dish sits next to itself, however many are at the table. */
const [A, B, C, D, E] = [palakPaneer, paratha, pavBhaji, dosa, dhokla];
const SERVED: readonly StaticImageData[] = [A, B, C, D, E, C, B, D, E, C, D, B];

/** A round table with a plate for everyone, as big as their portion. Adding someone moves the others round. */
function Table({ members, children }: { members: readonly PortionSize[]; children: ReactNode }) {
  const plate = members.length > 9 ? 'w-[19%]' : members.length > 7 ? 'w-[24%]' : 'w-[30%]';
  return (
    // The turned layers reach past the table, over the buttons beside it: taps go through them.
    <div className="pointer-events-none relative aspect-square w-[min(13rem,54vw)]">
      <div aria-hidden className="absolute inset-[7%] rounded-full bg-paper/45 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]" />
      {members.map((size, i) => (
        <div key={i} aria-hidden className="absolute inset-0 transition-transform duration-500 ease-[cubic-bezier(0.3,1.3,0.5,1)] motion-reduce:transition-none" style={{ transform: `rotate(${(360 * i) / members.length}deg)` }}>
          <span className={`tick-in mx-auto block aspect-square ${plate}`}>
            <Image src={SERVED[i % SERVED.length]!} alt="" sizes="64px" className="size-full rounded-full bg-[#E4E3DC] p-[2.5px] shadow-[0_4px_10px_rgb(0_0_0/0.5)] transition-transform duration-400 ease-[cubic-bezier(0.3,1.6,0.5,1)] motion-reduce:transition-none" style={{ transform: `scale(${PLATE_SCALE[size]})` }} draggable={false} loading="eager" />
          </span>
        </div>
      ))}
      <div className="absolute inset-0 grid place-content-center text-center" aria-live="polite">{children}</div>
    </div>
  );
}

/** How many people first; then one portion choice per person, starting at medium. */
function MembersStep({ draft, onAnswer, submitLabel }: StepProps) {
  const { t } = useI18n();
  const [members, setMembers] = useState<PortionSize[]>(draft.members ?? []);
  const setPortion = (person: number, size: PortionSize) => setMembers((m) => m.map((x, i) => (i === person ? size : x)));

  return (
    <StepForm title={t('members.title')} body={t('members.body')} valid={members.length > 0} submitLabel={submitLabel} onSubmit={() => onAnswer({ ...draft, members })}>
      <div className="glass tile-in flex items-center justify-between rounded-[1.75rem] px-3.5 py-4">
        <button type="button" disabled={members.length <= 1} onClick={() => setMembers((m) => m.slice(0, -1))} aria-label={t('members.remove')} className="grid size-11 shrink-0 place-items-center rounded-full bg-ink/15 transition-transform active:scale-90 disabled:opacity-35">
          <Icon name="minus" className="size-5" />
        </button>
        <Table members={members}>
          <p key={members.length} className="tick-in text-[2.5rem] font-semibold leading-none tracking-[-0.05em] tabular-nums">{members.length}</p>
          <p className="mt-0.5 text-[0.8125rem] text-muted">{t(members.length === 1 ? 'members.unit.one' : 'members.unit.other')}</p>
        </Table>
        <button type="button" disabled={members.length >= MAX_PEOPLE} onClick={() => setMembers((m) => [...m, 'medium'])} aria-label={t('members.add')} className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-paper transition-transform active:scale-90 disabled:opacity-35">
          <Icon name="plus" className="size-5" />
        </button>
      </div>
      {members.length > 0 && (
        <section className="step-in mt-6">
          <h2 className="text-[0.9375rem] font-semibold tracking-[-0.02em]">{t('members.portions')}</h2>
          <p className="mt-1 text-[0.8125rem] leading-snug text-muted">{t('members.portions.hint')}</p>
          <div className="mt-3 space-y-2">
            {members.map((size, i) => (
              <fieldset key={i} className="glass rounded-3xl py-1.5 pl-4 pr-1.5">
                <legend className="sr-only">{t('members.person', { n: i + 1 })}</legend>
                <div className="flex items-center justify-between gap-2">
                  <span aria-hidden className="whitespace-nowrap text-sm font-semibold">{t('members.person', { n: i + 1 })}</span>
                  <div className="grid w-50 shrink-0 grid-cols-3 rounded-2xl bg-paper/50">
                    {SIZES.map((s) => (
                      <label key={s} className="relative grid h-11 cursor-pointer place-items-center rounded-2xl text-[0.8125rem] font-semibold text-muted has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">
                        <input type="radio" name={`portion-${i}`} checked={size === s} onChange={() => setPortion(i, s)} className="absolute inset-0 cursor-pointer opacity-0" />
                        {t(`members.${s}`)}
                      </label>
                    ))}
                  </div>
                </div>
              </fieldset>
            ))}
          </div>
        </section>
      )}
    </StepForm>
  );
}

// ─── Diet, cuisines, meals ────────────────────────────────────────────────────────────────────────────────

const DIETS: readonly Diet[] = ['veg', 'egg', 'nonveg'];

/** Which days they don't eat egg or meat: none to start, tap to mark one. */
function DayPicker({ diet, days, onChange, reveal }: { diet: 'egg' | 'nonveg'; days: Weekday[]; onChange: (d: Weekday[]) => void; reveal: boolean }) {
  const { t } = useI18n();
  const box = useRef<HTMLFieldSetElement>(null);
  // It opens under the last choice, which on a small phone is behind the Continue button.
  useEffect(() => {
    if (reveal) box.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [reveal]);
  return (
    <fieldset ref={box} className="step-in scroll-mb-32 px-3 pb-3 text-paper">
      <legend className="px-2 pt-1 text-[0.9375rem] font-semibold">{t(`diet.days.${diet}`)}</legend>
      <div className="mt-3 grid grid-cols-7 rounded-[1.25rem] bg-paper/8 p-[3px]">
        {ALL_WEEKDAYS.map((d) => (
          <label key={d} className="relative flex h-14 cursor-pointer flex-col items-center justify-center gap-1 rounded-[1.0625rem] transition-colors has-checked:bg-coral has-checked:text-coral-ink motion-reduce:transition-none has-focus-visible:outline-2 has-focus-visible:outline-paper">
            <input type="checkbox" aria-label={t(`day.${d}`)} checked={days.includes(d)} onChange={() => onChange(toggle(days, d, ALL_WEEKDAYS))} className="absolute inset-0 cursor-pointer opacity-0" />
            <span aria-hidden className="whitespace-nowrap text-xs font-semibold leading-5 [&:is(:lang(ta),:lang(te),:lang(kn))]:text-[0.6875rem]">{t(`day.${d}.short`)}</span>
            {/* A cross as well as coral: about 1 in 12 men can't tell red from green. */}
            <span aria-hidden className="grid size-3 place-items-center">
              {days.includes(d) ? <Icon name="cross" className="size-3.5" /> : <span className="size-1.5 rounded-full bg-paper/30" />}
            </span>
          </label>
        ))}
      </div>
      <p aria-live="polite" className="mt-3 min-h-[2.625rem] px-2 text-sm leading-normal text-paper/70">{days.length === 0 ? t('diet.days.hint')
          : days.length === ALL_WEEKDAYS.length ? t('diet.days.all')
          : <strong className="font-semibold text-paper">{t('diet.days.only_veg', { days: days.map((d) => t(`day.${d}`)).join(', ') })}</strong>}</p>
    </fieldset>
  );
}

function DietStep({ draft, onAnswer, submitLabel }: StepProps) {
  const { t } = useI18n();
  const [diet, setDiet] = useState(draft.diet);
  const [vegDays, setVegDays] = useState<Weekday[]>(draft.veg_days ?? []);
  const submit = () => {
    if (!diet) return;
    const next: OnboardingDraft = { ...draft, diet };
    if (diet === 'veg') delete next.veg_days;
    else next.veg_days = vegDays;
    onAnswer(next);
  };
  return (
    <StepForm title={t('diet.title')} body={t('diet.body')} valid={diet !== undefined && (diet === 'veg' || vegDays.length < ALL_WEEKDAYS.length)} submitLabel={submitLabel} onSubmit={submit}>
      <fieldset className="space-y-2.5">
        <legend className="sr-only">{t('diet.title')}</legend>
        {DIETS.map((d, i) => (
          <div key={d} style={{ '--i': i } as React.CSSProperties} className={`tile-in ${choiceCard}`}>
            <Choice type="radio" name="diet" photo={DIET_PHOTOS[d]} label={t(`diet.${d}`)} hint={t(`diet.${d}.hint`)} checked={diet === d} onChange={() => setDiet(d)} />
            {d !== 'veg' && diet === d && <DayPicker diet={d} days={vegDays} onChange={setVegDays} reveal={draft.diet !== d} />}
          </div>
        ))}
      </fieldset>
    </StepForm>
  );
}

/** Everything is the starting answer, and what unticking the last choice goes back to. */
function CuisinesStep({ draft, onAnswer, submitLabel }: StepProps) {
  const { t } = useI18n();
  const [picked, setPicked] = useState<CuisineChoice[]>(draft.cuisines ?? []);
  return (
    <StepForm title={t('cuisines.title')} body={t('cuisines.body')} submitLabel={submitLabel} onSubmit={() => onAnswer({ ...draft, cuisines: picked })}>
      <fieldset className="grid grid-cols-2 gap-2.5">
        <legend className="sr-only">{t('cuisines.title')}</legend>
        <Tile i={0} wide photo={thali} type="checkbox" name="cuisines" label={t('cuisines.all')} hint={t('cuisines.all.hint')} checked={picked.length === 0} onChange={() => setPicked([])} />
        {CUISINE_CHOICES.map((c, i) => (
          <Tile key={c} i={i + 1} photo={CUISINE_PHOTOS[c]} type="checkbox" name="cuisines" label={t(`cuisines.${c}`)} hint={t(`cuisines.${c}.hint`)} checked={picked.includes(c)} onChange={() => setPicked(toggle(picked, c, CUISINE_CHOICES))} />
        ))}
      </fieldset>
    </StepForm>
  );
}

function SlotsStep({ draft, onAnswer, submitLabel }: StepProps) {
  const { t } = useI18n();
  const [slots, setSlots] = useState<MealSlot[]>(draft.slots ?? ['breakfast', 'lunch', 'dinner']);
  return (
    <StepForm title={t('slots.title')} body={t('slots.body')} valid={slots.length > 0} submitLabel={submitLabel} onSubmit={() => onAnswer({ ...draft, slots })}>
      <fieldset className="grid grid-cols-2 gap-2.5">
        <legend className="sr-only">{t('slots.title')}</legend>
        {SLOTS.map((s, i) => (
          <Tile key={s} i={i} photo={SLOT_PHOTOS[s]} type="checkbox" name="slots" label={t(`slots.${s}`)} hint={t(`slots.${s}.hint`)} checked={slots.includes(s)} onChange={() => setSlots(toggle(slots, s, SLOTS))} />
        ))}
      </fieldset>
    </StepForm>
  );
}

export const STEPS: Readonly<Record<OnboardingStepId, (p: StepProps) => ReactNode>> = {
  goals: GoalsStep,
  members: MembersStep,
  budget: BudgetStep,
  diet: DietStep,
  cuisines: CuisinesStep,
  slots: SlotsStep,
};

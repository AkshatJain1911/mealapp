'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ALL_WEEKDAYS, CUISINE_CHOICES, GOALS, type CuisineChoice, type Diet, type Goal, type MealSlot, type OnboardingDraft, type OnboardingStepId, type PortionSize, type Weekday } from '@mealapp/core';
import { formatPaise } from '@/i18n';
import { useI18n } from '@/i18n/use-i18n';
import { SLOTS } from './draft-store';
import { Choice, Icon, Label, PrimaryButton } from './ui';

export interface StepProps {
  draft: OnboardingDraft;
  /** Saves the answered draft and moves on. */
  onAnswer: (d: OnboardingDraft) => void;
  submitLabel: string;
}

function StepForm({ title, body, valid = true, submitLabel, onSubmit, children }: {
  title: string; body: string; valid?: boolean; submitLabel: string; onSubmit: () => void; children: ReactNode;
}) {
  return (
    <form className="flex flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); if (valid) onSubmit(); }}>
      <h1 tabIndex={-1} data-step-title className="mt-10 text-[1.875rem] font-bold leading-[1.2] tracking-[-0.03em] outline-none">{title}</h1>
      <p className="mt-3 text-[0.9375rem] leading-normal text-muted">{body}</p>
      <div className="mt-8 flex-1">{children}</div>
      <div className="sticky bottom-0 -mx-6 bg-linear-to-t from-paper from-75% to-transparent px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-8">
        <PrimaryButton disabled={!valid}>{submitLabel}</PrimaryButton>
      </div>
    </form>
  );
}

const toggle = <T,>(list: readonly T[], x: T, order: readonly T[]): T[] =>
  order.filter((o) => (o === x ? !list.includes(o) : list.includes(o)));

// ─── Goals ──────────────────────────────────────────────────────────────────────────────────────

function GoalsStep({ draft, onAnswer, submitLabel }: StepProps) {
  const { t } = useI18n();
  const [goals, setGoals] = useState<Goal[]>(draft.goals ?? []);
  return (
    <StepForm title={t('goals.title')} body={t('goals.body')} valid={goals.length > 0} submitLabel={submitLabel} onSubmit={() => onAnswer({ ...draft, goals })}>
      <fieldset className="space-y-2.5">
        <legend className="sr-only">{t('goals.title')}</legend>
        {GOALS.map((g) => (
          <Choice key={g} type="checkbox" name="goals" label={t(`goals.${g}`)} hint={t(`goals.${g}.hint`)} checked={goals.includes(g)} onChange={() => setGoals(toggle(goals, g, GOALS))} />
        ))}
      </fieldset>
    </StepForm>
  );
}

// ─── Household ──────────────────────────────────────────────────────────────────────────────────

const SIZES: readonly PortionSize[] = ['small', 'medium', 'large'];
const MAX_PEOPLE = 12;

/** How many people first; then one portion choice per person, starting at medium. */
function MembersStep({ draft, onAnswer, submitLabel }: StepProps) {
  const { t } = useI18n();
  const [members, setMembers] = useState<PortionSize[]>(draft.members ?? []);
  const setPortion = (person: number, size: PortionSize) => setMembers((m) => m.map((x, i) => (i === person ? size : x)));

  return (
    <StepForm title={t('members.title')} body={t('members.body')} valid={members.length > 0} submitLabel={submitLabel} onSubmit={() => onAnswer({ ...draft, members })}>
      <div className="flex items-center rounded-[1.75rem] bg-leaf p-6 text-leaf-ink">
        <div className="flex-1" aria-live="polite">
          <p className="text-[3.5rem] font-bold leading-none tracking-[-0.05em] tabular-nums">{members.length}</p>
          <p className="mt-1.5 text-[0.9375rem] text-leaf-muted">{t(members.length === 1 ? 'members.unit.one' : 'members.unit.other')}</p>
        </div>
        <div className="flex gap-2.5">
          <button type="button" disabled={members.length <= 1} onClick={() => setMembers((m) => m.slice(0, -1))} aria-label={t('members.remove')} className="grid size-13 place-items-center rounded-full bg-card active:bg-paper disabled:bg-card/40 disabled:text-leaf-ink/40">
            <Icon name="minus" />
          </button>
          <button type="button" disabled={members.length >= MAX_PEOPLE} onClick={() => setMembers((m) => [...m, 'medium'])} aria-label={t('members.add')} className="grid size-13 place-items-center rounded-full bg-leaf-ink text-leaf active:opacity-85 disabled:opacity-40">
            <Icon name="plus" />
          </button>
        </div>
      </div>
      {members.length > 0 && (
        <section className="step-in mt-8">
          <h2 className="text-lg font-bold tracking-tight">{t('members.portions')}</h2>
          <p className="mt-1 text-sm leading-normal text-muted">{t('members.portions.hint')}</p>
          <div className="mt-4 space-y-2.5">
            {members.map((size, i) => (
              <fieldset key={i} className="rounded-3xl bg-card py-2.5 pl-5 pr-2.5">
                <legend className="sr-only">{t('members.person', { n: i + 1 })}</legend>
                <div className="flex items-center justify-between gap-2">
                  <span aria-hidden className="whitespace-nowrap text-[0.9375rem] font-semibold">{t('members.person', { n: i + 1 })}</span>
                  <div className="grid w-50 shrink-0 grid-cols-3 rounded-2xl bg-paper">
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

// ─── Budget ─────────────────────────────────────────────────────────────────────────────────────

const RUPEE = 100; // paise
const BUDGET = { min: 800 * RUPEE, max: 3500 * RUPEE, step: 50 * RUPEE } as const;
export const DEFAULT_BUDGET_PAISE = 1800 * RUPEE;
const PRESETS = [1200 * RUPEE, DEFAULT_BUDGET_PAISE, 2500 * RUPEE];

function BudgetStep({ draft, onAnswer, submitLabel }: StepProps) {
  const { t, people } = useI18n();
  const [paise, setPaise] = useState(draft.budget_per_person_weekly_paise ?? DEFAULT_BUDGET_PAISE);
  const size = draft.members?.length ?? 1;
  const fill = ((paise - BUDGET.min) / (BUDGET.max - BUDGET.min)) * 100;

  return (
    <StepForm title={t('budget.title')} body={t('budget.body')} submitLabel={submitLabel} onSubmit={() => onAnswer({ ...draft, budget_per_person_weekly_paise: paise })}>
      <div className="rounded-[1.75rem] bg-leaf p-6 text-leaf-ink">
        <Label className="text-leaf-muted">{t('budget.per_person')}</Label>
        <p className="mt-2 text-[3.5rem] font-bold leading-none tracking-[-0.05em] tabular-nums">{formatPaise(paise)}</p>
        <input
          type="range" min={BUDGET.min} max={BUDGET.max} step={BUDGET.step} value={paise}
          onChange={(e) => setPaise(Number(e.target.value))}
          aria-label={t('budget.slider')} aria-valuetext={formatPaise(paise)}
          className="budget-range mt-4" style={{ '--fill': `${fill}%` } as React.CSSProperties}
        />
        <div className="flex justify-between text-xs font-medium text-leaf-muted">
          <span>{formatPaise(BUDGET.min)}</span>
          <span>{formatPaise(BUDGET.max)}</span>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between rounded-3xl bg-card px-5 py-4">
        <div>
          <Label>{t('budget.household', { people: people(size) })}</Label>
          <p className="mt-1 text-[1.375rem] font-bold tracking-tight tabular-nums">{formatPaise(paise * size)}</p>
        </div>
        <span className="grid size-13 place-items-center rounded-full bg-sky text-sky-ink"><Icon name="people" /></span>
      </div>
      <fieldset className="mt-7">
        <legend><Label>{t('budget.presets')}</Label></legend>
        <div className="mt-3 grid grid-cols-3 gap-2.5">
          {PRESETS.map((p) => (
            <button key={p} type="button" aria-pressed={p === paise} onClick={() => setPaise(p)} className="h-11 rounded-2xl bg-card text-sm font-semibold tabular-nums aria-pressed:bg-ink aria-pressed:text-paper">
              {formatPaise(p)}
            </button>
          ))}
        </div>
      </fieldset>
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
    <fieldset ref={box} className="step-in scroll-mb-32 px-3 pb-3 text-leaf-ink">
      <legend className="px-2 pt-1 text-[0.9375rem] font-semibold">{t(`diet.days.${diet}`)}</legend>
      <div className="mt-3 grid grid-cols-7 rounded-[1.25rem] bg-card/70 p-[3px]">
        {ALL_WEEKDAYS.map((d) => (
          <label key={d} className="relative flex h-14 cursor-pointer flex-col items-center justify-center gap-1 rounded-[1.0625rem] transition-colors has-checked:bg-coral has-checked:text-coral-ink motion-reduce:transition-none has-focus-visible:outline-2 has-focus-visible:outline-leaf-ink">
            <input type="checkbox" aria-label={t(`day.${d}`)} checked={days.includes(d)} onChange={() => onChange(toggle(days, d, ALL_WEEKDAYS))} className="absolute inset-0 cursor-pointer opacity-0" />
            <span aria-hidden className="whitespace-nowrap text-xs font-semibold leading-5 [&:is(:lang(ta),:lang(te),:lang(kn))]:text-[0.6875rem]">{t(`day.${d}.short`)}</span>
            {/* A cross as well as coral: about 1 in 12 men can't tell red from green. */}
            <span aria-hidden className="grid size-3 place-items-center">
              {days.includes(d) ? <Icon name="cross" className="size-3.5" /> : <span className="size-1.5 rounded-full bg-leaf-muted/45" />}
            </span>
          </label>
        ))}
      </div>
      <p aria-live="polite" className="mt-3 min-h-[2.625rem] px-2 text-sm leading-normal text-leaf-muted">{days.length === 0 ? t('diet.days.hint')
          : days.length === ALL_WEEKDAYS.length ? t('diet.days.all')
          : <strong className="font-semibold text-leaf-ink">{t('diet.days.only_veg', { days: days.map((d) => t(`day.${d}`)).join(', ') })}</strong>}</p>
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
        {DIETS.map((d) => (
          <div key={d} className="rounded-3xl has-checked:bg-leaf">
            <Choice type="radio" name="diet" label={t(`diet.${d}`)} hint={t(`diet.${d}.hint`)} checked={diet === d} onChange={() => setDiet(d)} />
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
      <fieldset className="space-y-2.5">
        <legend className="sr-only">{t('cuisines.title')}</legend>
        <Choice type="checkbox" name="cuisines" label={t('cuisines.all')} hint={t('cuisines.all.hint')} checked={picked.length === 0} onChange={() => setPicked([])} />
        {CUISINE_CHOICES.map((c) => (
          <Choice key={c} type="checkbox" name="cuisines" label={t(`cuisines.${c}`)} hint={t(`cuisines.${c}.hint`)} checked={picked.includes(c)} onChange={() => setPicked(toggle(picked, c, CUISINE_CHOICES))} />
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
      <fieldset className="space-y-2.5">
        <legend className="sr-only">{t('slots.title')}</legend>
        {SLOTS.map((s) => (
          <Choice key={s} type="checkbox" name="slots" label={t(`slots.${s}`)} hint={t(`slots.${s}.hint`)} checked={slots.includes(s)} onChange={() => setSlots(toggle(slots, s, SLOTS))} />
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

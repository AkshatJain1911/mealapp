'use client';

import { useState, type ReactNode } from 'react';
import type { Cuisine, Diet, MealSlot, OnboardingDraft, OnboardingStepId, PortionSize } from '@mealapp/core';
import { formatPaise, people, t } from '@/i18n';
import { CUISINES, SLOTS } from './draft-store';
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

// ─── Household ──────────────────────────────────────────────────────────────────────────────────

const SIZES: readonly PortionSize[] = ['small', 'medium', 'large'];
const MAX_PEOPLE = 12;

/** How many people first; then one portion choice per person, starting at medium. */
function MembersStep({ draft, onAnswer, submitLabel }: StepProps) {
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

// ─── Diet, cuisines, meals ──────────────────────────────────────────────────────────────────────

const DIETS: readonly Diet[] = ['veg', 'egg', 'nonveg'];

function DietStep({ draft, onAnswer, submitLabel }: StepProps) {
  const [diet, setDiet] = useState(draft.diet);
  return (
    <StepForm title={t('diet.title')} body={t('diet.body')} valid={diet !== undefined} submitLabel={submitLabel}
      onSubmit={() => { if (diet) onAnswer({ ...draft, diet }); }}>
      <fieldset className="space-y-2.5">
        <legend className="sr-only">{t('diet.title')}</legend>
        {DIETS.map((d) => (
          <Choice key={d} type="radio" name="diet" label={t(`diet.${d}`)} hint={t(`diet.${d}.hint`)} checked={diet === d} onChange={() => setDiet(d)} />
        ))}
      </fieldset>
    </StepForm>
  );
}

const toggle = <T,>(list: readonly T[], x: T, order: readonly T[]): T[] =>
  order.filter((o) => (o === x ? !list.includes(o) : list.includes(o)));

function CuisinesStep({ draft, onAnswer, submitLabel }: StepProps) {
  // [] is a real answer (no preference); undefined means nothing picked yet.
  const [picked, setPicked] = useState<Cuisine[] | undefined>(draft.cuisines);
  return (
    <StepForm title={t('cuisines.title')} body={t('cuisines.body')} valid={picked !== undefined} submitLabel={submitLabel}
      onSubmit={() => { if (picked) onAnswer({ ...draft, cuisines: picked }); }}>
      <fieldset className="space-y-2.5">
        <legend className="sr-only">{t('cuisines.title')}</legend>
        {CUISINES.map((c) => (
          <Choice key={c} type="checkbox" name="cuisines" label={t(`cuisines.${c}`)} hint={t(`cuisines.${c}.hint`)} checked={picked?.includes(c) ?? false}
            onChange={() => {
              const next = toggle(picked ?? [], c, CUISINES);
              setPicked(next.length > 0 ? next : undefined);
            }} />
        ))}
        <Choice type="checkbox" name="cuisines" label={t('cuisines.all')} hint={t('cuisines.all.hint')} checked={picked?.length === 0}
          onChange={() => setPicked(picked?.length === 0 ? undefined : [])} />
      </fieldset>
    </StepForm>
  );
}

function SlotsStep({ draft, onAnswer, submitLabel }: StepProps) {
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
  members: MembersStep,
  budget: BudgetStep,
  diet: DietStep,
  cuisines: CuisinesStep,
  slots: SlotsStep,
};

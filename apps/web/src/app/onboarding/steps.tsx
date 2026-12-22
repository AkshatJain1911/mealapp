'use client';

import { useState, type ReactNode } from 'react';
import {
  WHEAT_CHECK_STATES, answerHomeState, answerWheatCheck, dietPreselection, parseHomeState,
  type Cuisine, type Diet, type IndianState, type MealSlot, type OnboardingDraft, type OnboardingStepId, type PortionSize,
} from '@mealapp/core';
import { formatPaise, people, t } from '@/i18n';
import { ALL_STATES, STATE_NAMES } from '@/i18n/states';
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

const SIZES: readonly PortionSize[] = ['large', 'medium', 'small'];
const MAX_PEOPLE = 12;

function MembersStep({ draft, onAnswer, submitLabel }: StepProps) {
  const [members, setMembers] = useState<PortionSize[]>(draft.members ?? []);
  const change = (size: PortionSize, by: 1 | -1) =>
    setMembers((m) => SIZES.flatMap((s) => Array<PortionSize>(m.filter((x) => x === s).length + (s === size ? by : 0)).fill(s)));

  return (
    <StepForm title={t('members.title')} body={t('members.body')} valid={members.length > 0} submitLabel={submitLabel} onSubmit={() => onAnswer({ ...draft, members })}>
      <ul className="space-y-2.5">
        {SIZES.map((size) => {
          const n = members.filter((m) => m === size).length;
          const label = t(`members.${size}`);
          return (
            <li key={size} className="flex items-center rounded-3xl bg-card py-3.5 pl-5 pr-3.5">
              <span className="flex-1">
                <span className="block font-semibold">{label}</span>
                <span className="mt-0.5 block text-sm text-muted">{t(`members.${size}.hint`)}</span>
              </span>
              <button type="button" disabled={n === 0} onClick={() => change(size, -1)} aria-label={t('members.remove', { size: label })} className="grid size-11 place-items-center rounded-full bg-paper active:bg-track disabled:text-faint">
                <Icon name="minus" className="size-5" />
              </button>
              <span aria-live="polite" className="w-10 text-center text-lg font-bold tabular-nums">{n}</span>
              <button type="button" disabled={members.length >= MAX_PEOPLE} onClick={() => change(size, 1)} aria-label={t('members.add', { size: label })} className="grid size-11 place-items-center rounded-full bg-ink text-paper active:opacity-85 disabled:bg-track disabled:text-muted">
                <Icon name="plus" className="size-5" />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex items-center justify-between rounded-3xl bg-leaf p-5 text-leaf-ink">
        <div>
          <Label className="text-leaf-muted">{t('members.total')}</Label>
          <p className="mt-1 text-2xl font-bold tracking-tight">{people(members.length)}</p>
        </div>
        <Icon name="people" />
      </div>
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

// ─── Home state ─────────────────────────────────────────────────────────────────────────────────

/** Matches part of a name, plus the short forms, old names and Devanagari core understands. */
function matchingStates(query: string): IndianState[] {
  const q = query.trim().toLowerCase();
  if (!q) return ALL_STATES;
  const answer = parseHomeState(q);
  return ALL_STATES.filter((s) => STATE_NAMES[s].toLowerCase().includes(q) || (answer.kind === 'state' && answer.state === s));
}

function HomeStateStep({ draft, onAnswer, submitLabel }: StepProps) {
  const [state, setState] = useState(draft.home_state);
  const [query, setQuery] = useState('');
  const matches = matchingStates(query);

  return (
    <StepForm title={t('home_state.title')} body={t('home_state.body')} valid={state !== undefined} submitLabel={submitLabel}
      onSubmit={() => { if (state) onAnswer(answerHomeState(draft, { kind: 'state', state })); }}>
      <label className="flex h-13 items-center gap-3 rounded-full bg-card px-5 text-muted focus-within:outline-2 focus-within:outline-ink">
        <Icon name="search" className="size-5 shrink-0" />
        <input
          type="search" value={query} onChange={(e) => setQuery(e.target.value)}
          // Enter filters; it should not submit a state picked earlier and now out of sight.
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }}
          placeholder={t('home_state.search')} aria-label={t('home_state.search')} autoComplete="off" enterKeyHint="search"
          className="h-full min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-muted"
        />
      </label>
      <fieldset className="mt-3 space-y-2">
        <legend className="sr-only">{t('home_state.title')}</legend>
        {matches.map((s) => (
          <Choice key={s} type="radio" name="home_state" label={STATE_NAMES[s]} checked={state === s} onChange={() => setState(s)} />
        ))}
      </fieldset>
      <p role="status" className="px-1 text-[0.9375rem] leading-normal text-muted">{matches.length === 0 && t('home_state.empty')}</p>
    </StepForm>
  );
}

function WheatCheckStep({ draft, onAnswer, submitLabel }: StepProps) {
  const [choice, setChoice] = useState<IndianState | 'none' | undefined>(draft.wheat_check_done ? 'none' : undefined);
  return (
    <StepForm title={t('wheat.title')} body={t('wheat.body')} valid={choice !== undefined} submitLabel={submitLabel}
      onSubmit={() => {
        if (choice) onAnswer(answerWheatCheck(draft, choice === 'none' ? { kind: 'skip' } : { kind: 'state', state: choice }));
      }}>
      <fieldset className="space-y-2.5">
        <legend className="sr-only">{t('wheat.title')}</legend>
        {WHEAT_CHECK_STATES.map((s) => (
          <Choice key={s} type="radio" name="wheat" label={STATE_NAMES[s]} checked={choice === s} onChange={() => setChoice(s)} />
        ))}
        <Choice type="radio" name="wheat" label={t('wheat.none')} checked={choice === 'none'} onChange={() => setChoice('none')} />
      </fieldset>
    </StepForm>
  );
}

// ─── Diet, cuisines, meals ──────────────────────────────────────────────────────────────────────

const DIETS: readonly Diet[] = ['veg', 'egg', 'nonveg'];

function DietStep({ draft, onAnswer, submitLabel }: StepProps) {
  const suggested = draft.diet ? undefined : dietPreselection(draft);
  const [diet, setDiet] = useState(draft.diet ?? suggested);
  return (
    <StepForm title={t('diet.title')} body={t('diet.body')} valid={diet !== undefined} submitLabel={submitLabel}
      onSubmit={() => { if (diet) onAnswer({ ...draft, diet }); }}>
      <fieldset className="space-y-2.5">
        <legend className="sr-only">{t('diet.title')}</legend>
        {DIETS.map((d) => (
          <Choice key={d} type="radio" name="diet" label={t(`diet.${d}`)} hint={t(`diet.${d}.hint`)} checked={diet === d} onChange={() => setDiet(d)} />
        ))}
      </fieldset>
      {suggested && draft.home_state && (
        <p className="mt-4 rounded-3xl bg-peach px-5 py-4 text-sm leading-normal text-peach-ink">
          {t('diet.preselected', { state: STATE_NAMES[draft.home_state] })}
        </p>
      )}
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
  home_state: HomeStateStep,
  home_state_wheat_check: WheatCheckStep,
  diet: DietStep,
  cuisines: CuisinesStep,
  slots: SlotsStep,
};

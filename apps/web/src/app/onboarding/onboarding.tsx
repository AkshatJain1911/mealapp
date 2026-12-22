'use client';

import { useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  ONBOARDING_ORDER, answerHomeState, canVisitStep, nextOnboardingStep, stepAfter, stepBefore,
  type OnboardingDraft, type OnboardingStepId,
} from '@mealapp/core';
import { t } from '@/i18n';
import { saveDraft, useDraft } from './draft-store';
import { DEFAULT_BUDGET_PAISE, STEPS } from './steps';
import { Summary } from './summary';
import { TopBar } from './ui';

type Screen = OnboardingStepId | 'done';

// The wheat check is a follow-up to the cuisines question, so it shares its number: always six steps.
const NUMBERED = ONBOARDING_ORDER.filter((s) => s !== 'home_state_wheat_check');
const numberOf = (s: OnboardingStepId) => NUMBERED.indexOf(s === 'home_state_wheat_check' ? 'cuisines' : s) + 1;

/** The requested screen if the answers so far allow it, else the first unanswered question. */
function screenFor(requested: string | null, d: OnboardingDraft): Screen {
  const step = ONBOARDING_ORDER.find((s) => s === requested);
  return step && canVisitStep(d, step) ? step : (nextOnboardingStep(d) ?? 'done');
}

/** What Skip saves, for the questions that have a sensible answer without the user. */
function skipAnswer(step: OnboardingStepId, d: OnboardingDraft): OnboardingDraft | null {
  if (step === 'budget') return { ...d, budget_per_person_weekly_paise: DEFAULT_BUDGET_PAISE };
  if (step === 'home_state') return answerHomeState(d, { kind: 'skip' });
  return null;
}

// Each step is a history entry, so Android's back button walks back through the questions.
const go = (screen: Screen, how: 'pushState' | 'replaceState' = 'pushState', editing = false) =>
  window.history[how](null, '', `?step=${screen}${editing ? '&edit=1' : ''}`);

export function OnboardingShell({ children }: { children?: React.ReactNode }) {
  return <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-x-clip px-6 pt-5">{children}</main>;
}

export function Onboarding() {
  const params = useSearchParams();
  const draft = useDraft();
  const screen = draft && screenFor(params.get('step'), draft);
  const main = useRef<HTMLDivElement>(null);
  const shown = useRef<Screen | null>(null);

  // On a new question, start at the top and move focus to its title.
  useEffect(() => {
    if (shown.current && screen && shown.current !== screen) {
      window.scrollTo(0, 0);
      main.current?.querySelector<HTMLElement>('[data-step-title]')?.focus({ preventScroll: true });
    }
    shown.current = screen;
  }, [screen]);

  if (!draft || !screen) return <OnboardingShell><TopBar step={1} total={NUMBERED.length} /></OnboardingShell>;

  if (screen === 'done') {
    return (
      <OnboardingShell>
        <div ref={main}>
          <TopBar total={NUMBERED.length} onBack={() => go('slots', 'replaceState')} />
          <Summary draft={draft} onEdit={(step) => go(step, 'pushState', true)} />
        </div>
      </OnboardingShell>
    );
  }

  const editing = params.get('edit') === '1' && nextOnboardingStep(draft) === null;
  const answer = (d: OnboardingDraft) => {
    saveDraft(d);
    // After an edit, return to the summary unless the change raised a new question.
    go((editing ? nextOnboardingStep(d) : stepAfter(d, screen)) ?? 'done');
  };
  const previous = editing ? 'done' : stepBefore(draft, screen);
  const skipped = skipAnswer(screen, draft);
  const Step = STEPS[screen];

  return (
    <OnboardingShell>
      <div ref={main} key={screen} className="flex flex-1 flex-col">
        <TopBar
          step={numberOf(screen)} total={NUMBERED.length}
          onBack={previous ? () => go(previous, 'replaceState') : undefined}
          onSkip={skipped && !editing ? () => answer(skipped) : undefined}
        />
        <div className="step-in flex flex-1 flex-col">
          <Step draft={draft} onAnswer={answer} submitLabel={t(editing ? 'nav.save' : screen === 'slots' ? 'nav.finish' : 'nav.continue')} />
        </div>
      </div>
    </OnboardingShell>
  );
}

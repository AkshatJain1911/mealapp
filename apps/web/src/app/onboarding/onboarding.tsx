'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ONBOARDING_ORDER, canVisitStep, nextOnboardingStep, stepAfter, stepBefore,
  type OnboardingDraft, type OnboardingStepId,
} from '@mealapp/core';
import { savedLanguage } from '@/first-run/storage';
import { LanguageContext, useI18n } from '@/i18n/use-i18n';
import { goBack, startSetup } from '@/nav/nav';
import { saveDraft, useDraft } from './draft-store';
import { DEFAULT_BUDGET_PAISE, STEPS } from './steps';
import { Summary } from './summary';
import { TopBar } from './ui';

type Screen = OnboardingStepId | 'done';

const TOTAL = ONBOARDING_ORDER.length;

/** The requested screen if the answers so far allow it, else the first unanswered question. */
function screenFor(requested: string | null, d: OnboardingDraft): Screen {
  const step = ONBOARDING_ORDER.find((s) => s === requested);
  return step && canVisitStep(d, step) ? step : (nextOnboardingStep(d) ?? 'done');
}

/**
 * Each step is a history entry, so Android's back button walks back through the questions. Opened
 * from the plan (?from=plan, to change an answer) it stays one entry: Back returns to the plan.
 */
const fromPlan = () => new URLSearchParams(window.location.search).get('from') === 'plan';
const go = (screen: Screen, how: 'pushState' | 'replaceState' = 'pushState', editing = false) =>
  window.history[fromPlan() ? 'replaceState' : how](null, '', `?step=${screen}${editing ? '&edit=1' : ''}${fromPlan() ? '&from=plan' : ''}`);

export function OnboardingShell({ children }: { children?: React.ReactNode }) {
  const { lang } = useI18n();
  return <main lang={lang} className="mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-x-clip px-6 pt-5">{children}</main>;
}

// The language only changes in the intro, on another page; React re-reads it when this page is shown again.
const noChanges = () => () => {};

export function Onboarding() {
  const lang = useSyncExternalStore(noChanges, savedLanguage, () => 'en' as const);
  return <LanguageContext value={lang}><Questions /></LanguageContext>;
}

function Questions() {
  const { t } = useI18n();
  const params = useSearchParams();
  const router = useRouter();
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

  if (!draft || !screen) return <OnboardingShell><TopBar step={1} total={TOTAL} /></OnboardingShell>;

  if (screen === 'done') {
    return (
      <OnboardingShell>
        <div ref={main}>
          <TopBar total={TOTAL} onBack={() => (fromPlan() ? goBack(router, '/plan') : go('slots', 'replaceState'))} />
          {/* First time: the week's setup starts at the plan. From the plan: back to it. */}
          <Summary draft={draft} onEdit={(step) => go(step, 'pushState', true)} onContinue={() => (fromPlan() ? goBack(router, '/plan') : startSetup(router))} />
        </div>
      </OnboardingShell>
    );
  }

  const editing = params.get('edit') === '1' && nextOnboardingStep(draft) === null;
  const answer = (d: OnboardingDraft) => {
    saveDraft(d);
    go((editing ? null : stepAfter(screen)) ?? 'done');
  };
  const previous = editing ? 'done' : stepBefore(screen);
  // Only these two have a sensible answer without the user. Goals can also be cleared later.
  const skipped: OnboardingDraft | undefined =
    screen === 'goals' ? { ...draft, goals: [] }
    : screen === 'budget' && !editing ? { ...draft, budget_per_person_weekly_paise: DEFAULT_BUDGET_PAISE }
    : undefined;
  const Step = STEPS[screen];

  return (
    <OnboardingShell>
      <div ref={main} key={screen} className="flex flex-1 flex-col">
        <TopBar
          step={ONBOARDING_ORDER.indexOf(screen) + 1} total={TOTAL}
          // Before the first question is the intro's name screen.
          onBack={() => (previous ? go(previous, 'replaceState') : router.replace('/?at=name'))}
          onSkip={skipped && (() => answer(skipped))}
        />
        <div className="step-in flex flex-1 flex-col">
          <Step draft={draft} onAnswer={answer} submitLabel={t(editing ? 'nav.save' : screen === 'slots' ? 'nav.finish' : 'nav.continue')} />
        </div>
      </div>
    </OnboardingShell>
  );
}

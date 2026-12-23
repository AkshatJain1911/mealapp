'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ONBOARDING_ORDER, canVisitStep, nextOnboardingStep, stepAfter, stepBefore,
  type OnboardingDraft, type OnboardingStepId,
} from '@mealapp/core';
import { introFontVar } from '@/first-run/intro-font';
import thali from '@/first-run/welcome/thali.webp';
import { savedLanguage } from '@/first-run/storage';
import { LanguageContext, useI18n } from '@/i18n/use-i18n';
import { goBack, startSetup } from '@/nav/nav';
import { saveDraft, useDraft } from './draft-store';
import { DEFAULT_BUDGET_PAISE, STEPS } from './steps';
import { TopBar } from './ui';

const TOTAL = ONBOARDING_ORDER.length;

/**
 * The requested question if the answers so far allow it, else the first unanswered one. With everything
 * answered (the pencil on the plan), the questions start over with the answers filled in.
 */
function screenFor(requested: string | null, d: OnboardingDraft): OnboardingStepId {
  const step = ONBOARDING_ORDER.find((s) => s === requested);
  return step && canVisitStep(d, step) ? step : (nextOnboardingStep(d) ?? ONBOARDING_ORDER[0]!);
}

/**
 * Each step is a history entry, so Android's back button walks back through the questions. Opened
 * from the plan (?from=plan, the pencil, to change an answer) it stays one entry: Back returns to the plan.
 */
const fromPlan = () => new URLSearchParams(window.location.search).get('from') === 'plan';
const go = (screen: OnboardingStepId, how: 'pushState' | 'replaceState' = 'pushState') =>
  window.history[fromPlan() ? 'replaceState' : how](null, '', `?step=${screen}${fromPlan() ? '&from=plan' : ''}`);

/** The intro's dark look carries on. Its thali waits in the corner and turns a little with every question. */
export function OnboardingShell({ step = 0, children }: { step?: number; children?: React.ReactNode }) {
  const { lang } = useI18n();
  useEffect(() => {
    const chrome = (c: string) => document.querySelector('meta[name="theme-color"]')?.setAttribute('content', c);
    chrome('#0b0b0a');
    // Behind the page too, where it bounces. Not `body:has(.night)`: Next keeps a left page in the document, hidden.
    document.body.style.background = '#0b0b0a';
    return () => {
      chrome('#efede7');
      document.body.style.background = '';
    };
  }, []);
  return (
    <div className={`night ${introFontVar}`}>
      <main lang={lang} className="relative isolate mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-x-clip px-5 pt-5">
        <div aria-hidden className="pointer-events-none absolute -top-40 -right-48 -z-10 size-[27rem] opacity-60">
          <div className="size-full transition-transform duration-1000 ease-[cubic-bezier(0.3,1.3,0.4,1)] motion-reduce:transition-none" style={{ transform: `rotate(${step * 52}deg)` }}>
            <Image src={thali} alt="" sizes="432px" className="size-full" draggable={false} loading="eager" />
          </div>
          <div className="absolute inset-0 bg-[linear-gradient(200deg,transparent_35%,var(--color-paper)_72%)]" />
        </div>
        {children}
      </main>
    </div>
  );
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
  const shown = useRef<OnboardingStepId | null>(null);

  // On a new question, start at the top and move focus to its title.
  useEffect(() => {
    if (shown.current && screen && shown.current !== screen) {
      window.scrollTo(0, 0);
      main.current?.querySelector<HTMLElement>('[data-step-title]')?.focus({ preventScroll: true });
    }
    shown.current = screen;
  }, [screen]);

  if (!draft || !screen) return <OnboardingShell><TopBar step={1} total={TOTAL} /></OnboardingShell>;

  const setUp = nextOnboardingStep(draft) === null;
  const next = stepAfter(screen);
  const answer = (d: OnboardingDraft) => {
    // Keeps this question on screen while the plan opens: with every answer in, a bare URL means the first one.
    if (!next) go(screen, 'replaceState');
    saveDraft(d);
    if (next) go(next);
    // From the plan: back to it, which plans the rest of the week for the new answers. First time: the week's setup starts at the plan.
    else if (fromPlan()) goBack(router, '/plan');
    else startSetup(router);
  };
  const previous = stepBefore(screen);
  // Only these two have a sensible answer without the user. When changing answers, Skip leaves the goals as they are.
  const skipped: OnboardingDraft | undefined =
    screen === 'goals' ? { ...draft, goals: (setUp && draft.goals) || [] }
    : screen === 'budget' && !setUp ? { ...draft, budget_per_person_weekly_paise: DEFAULT_BUDGET_PAISE }
    : undefined;
  const Step = STEPS[screen];

  return (
    <OnboardingShell step={ONBOARDING_ORDER.indexOf(screen)}>
      <div ref={main} key={screen} className="flex flex-1 flex-col">
        <TopBar
          step={ONBOARDING_ORDER.indexOf(screen) + 1} total={TOTAL}
          // Before the first question is the intro's name screen, or the plan when changing answers.
          onBack={() => (previous ? go(previous, 'replaceState') : fromPlan() ? goBack(router, '/plan') : router.replace(setUp ? '/plan' : '/?at=name'))}
          onSkip={skipped && (() => answer(skipped))}
        />
        <div className="step-in flex flex-1 flex-col">
          <Step draft={draft} onAnswer={answer} submitLabel={t(next ? 'nav.continue' : 'nav.finish')} />
        </div>
      </div>
    </OnboardingShell>
  );
}

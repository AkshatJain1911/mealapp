'use client';

import { AnimatePresence, LayoutGroup, LazyMotion, MotionConfig, domMax, m, useReducedMotion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isSetupDone } from '@/app/onboarding/draft-store';
import { HomeScreen } from '@/home/components/home-screen';
import { t } from '@/i18n';
import { ft } from '@/i18n/first-run';
import { FeaturesScreen } from './features/features-screen';
import { LanguageScreen, NameScreen } from './screens';
import { EMPTY_PROFILE, loadProfile, saveProfile, type AgeRange, type FirstRunProfile } from './storage';
import { Thali, type BowlFill } from './thali';
import { BackButton } from './ui';
import { useVisualViewportVars } from './use-visual-viewport';

type Phase = 'boot' | 'splash' | 'language' | 'features' | 'name' | 'home';

// Splash timeline (ms). The full build runs once; returning users get the assembled logo, briefly.
const SPLASH_FULL_MS = 2800;
const SPLASH_QUICK_MS = 300;
const WORDMARK_AT = 1.25;
const TAGLINE_AT = 1.5;
const MOVE = { duration: 0.7, ease: [0.65, 0, 0.3, 1] } as const; // splash logo → header, one continuous move
const SPLASH_LOGO = 156;
const HEADER_LOGO = 42;

const ALL: BowlFill = [true, true, true];
const fillOf = (n: number): BowlFill => [n >= 1, n >= 2, n >= 3];

/**
 * The household questions live at /onboarding, between the name screen and home. That page comes back
 * here with ?at=name (its back arrow) or ?at=home (finished), and both skip the splash. Finishing
 * onboarding goes to the week plan (/plan) once, to see the week; after that the app opens on Today.
 */
const SETUP_URL = '/onboarding';
/** The splash plays once per page load: coming back to Today from the bottom bar goes straight in. */
let splashShown = false;
function entryPhase(p: FirstRunProfile): Phase {
  const at = new URLSearchParams(window.location.search).get('at');
  if (!p.completed) return 'splash';
  if (at === 'name') return 'name';
  if (isSetupDone() && (at === 'home' || splashShown)) return 'home';
  return 'splash';
}

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function FirstRun() {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <Flow />
      </MotionConfig>
    </LazyMotion>
  );
}

/** Just finished onboarding: the week plan. Restarting onboarding is a dev-only button on /plan. */
const DONE_ROUTE = '/plan';

function Flow() {
  const router = useRouter();
  const reduce = useReducedMotion() ?? false;
  const [phase, setPhase] = useState<Phase>('boot');
  const [quick, setQuick] = useState(false);
  const [profile, setProfile] = useState<FirstRunProfile>(EMPTY_PROFILE);
  const [filled, setFilled] = useState(0);
  /** Onboarding just finished (?at=home): show the week once instead of Today. */
  const [toPlan, setToPlan] = useState(false);
  const timers = useRef<number[]>([]);
  useVisualViewportVars();

  const later = useCallback((fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Read storage before the first client paint, so a returning user never sees the long intro start.
  useIsoLayoutEffect(() => {
    const p = loadProfile();
    setProfile(p);
    const entry = entryPhase(p);
    setToPlan(new URLSearchParams(window.location.search).get('at') === 'home');
    setQuick(p.completed);
    setFilled(entry === 'name' ? 1 : p.completed ? (isSetupDone() ? 3 : 2) : 0);
    setPhase(entry);
  }, []);

  // Someone who left partway through the household questions goes back to them.
  const leaveSplash = useCallback(() => {
    if (profile.completed && !isSetupDone()) router.replace(SETUP_URL);
    else setPhase((ph) => (ph === 'splash' ? (profile.completed ? 'home' : 'language') : ph));
  }, [profile.completed, router]);

  // Fetched while the user types their name, so the next screen opens at once on a slow connection.
  useEffect(() => { if (phase === 'name') router.prefetch(SETUP_URL); }, [phase, router]);

  useEffect(() => {
    if (phase !== 'splash') return;
    const id = window.setTimeout(leaveSplash, quick ? SPLASH_QUICK_MS : SPLASH_FULL_MS);
    return () => clearTimeout(id);
  }, [phase, quick, leaveSplash]);

  useEffect(() => {
    router.prefetch(DONE_ROUTE);
  }, [router]);

  useEffect(() => {
    if (phase !== 'home') return;
    splashShown = true;
    // Next keeps this route mounted: on the next visit the layout effect above runs again and, with
    // no ?at=home in the URL, clears toPlan, so Today shows.
    if (toPlan) router.replace(DONE_ROUTE);
  }, [phase, toPlan, router]);

  // Browser chrome follows the screen: mint while the splash is up.
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', phase === 'boot' || phase === 'splash' ? '#b8e0a8' : '#efede7');
  }, [phase]);

  const update = (patch: Partial<FirstRunProfile>) => setProfile((p) => ({ ...p, ...patch }));
  const lang = profile.language;
  const onSplash = phase === 'boot' || phase === 'splash';

  const continueFromLanguage = () => {
    saveProfile(profile);
    setFilled((n) => Math.max(n, 1));
    setPhase('features');
  };
  // Today, with its bottom bar (never during the splash or onboarding).
  if (phase === 'home' && !toPlan) return <HomeScreen />;

  const continueFromName = () => {
    const done: FirstRunProfile = { ...profile, name: profile.name.trim(), completed: true };
    saveProfile(done);
    setProfile(done);
    setFilled(2);
    if (isSetupDone()) {
      later(() => setFilled(3), 200);
      later(() => setPhase('home'), 760);
    } else {
      // Replace, not push: Back from the first question should leave the app, not bounce off this page.
      later(() => router.replace(SETUP_URL), 320);
    }
  };

  return (
    <div lang={lang} className="fixed inset-x-0 top-0 bg-paper" style={{ height: 'var(--vvh, 100dvh)', transform: 'translate3d(0, var(--vv-top, 0px), 0)' }}>
      <div className="relative mx-auto flex h-full w-full max-w-[430px] flex-col overflow-hidden">
        <LayoutGroup>
          {!onSplash && (
            <header className="relative z-30 flex h-[68px] shrink-0 items-center justify-between px-5">
              <AnimatePresence mode="wait" initial={false}>
                {phase === 'features' || phase === 'name' ? (
                  <m.div key="back" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                    <BackButton label={ft(lang, 'back')} onClick={() => setPhase(phase === 'name' ? 'features' : 'language')} />
                  </m.div>
                ) : (
                  <m.span key="word" className="text-[17px] font-extrabold tracking-[-0.03em]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, delay: phase === 'home' ? 0 : 0.5 }}>
                    {t('app.name')}
                  </m.span>
                )}
              </AnimatePresence>
              <m.div
                layoutId={reduce ? undefined : 'thali'}
                transition={MOVE}
                initial={reduce ? { opacity: 0 } : false}
                animate={{ opacity: 1 }}
                className="size-[42px]"
                role="img"
                aria-label={ft(lang, 'progress.label', { n: filled })}
              >
                <Thali size={HEADER_LOGO} filled={fillOf(filled)} initialFilled={ALL} />
              </m.div>
            </header>
          )}

          <main className="relative z-0 flex min-h-0 flex-1 flex-col">
            <AnimatePresence mode="wait">
              {phase === 'language' && (
                <LanguageScreen key="language" lang={lang} onPick={(language) => update({ language })} onContinue={continueFromLanguage} delay={0.28} />
              )}
              {phase === 'features' && <FeaturesScreen key="features" lang={lang} onContinue={() => setPhase('name')} />}
              {phase === 'name' && (
                <NameScreen
                  key="name"
                  lang={lang}
                  name={profile.name}
                  age={profile.age}
                  onName={(name) => update({ name })}
                  onAge={(age: AgeRange | undefined) => setProfile((p) => {
                    const next: FirstRunProfile = { language: p.language, name: p.name, completed: p.completed };
                    return age ? { ...next, age } : next;
                  })}
                  onContinue={continueFromName}
                />
              )}
            </AnimatePresence>
          </main>

          {/* Mint backdrop with the wordmark: fades to the page colour while the logo moves to the header. */}
          <AnimatePresence>
            {onSplash && (
              <m.div
                key="mint"
                className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-mint"
                exit={{ opacity: 0, transition: { duration: quick ? 0.35 : 0.5, delay: quick ? 0 : 0.1 } }}
                onClick={leaveSplash}
              >
                <SplashStack quick={quick} visible={phase === 'splash'}>
                  <div style={{ width: SPLASH_LOGO, height: SPLASH_LOGO }} />
                </SplashStack>
                <button type="button" onClick={leaveSplash} className="sr-only focus:not-sr-only focus:absolute focus:bottom-6 focus:rounded-full focus:bg-card focus:px-5 focus:py-3 focus:text-[14px] focus:font-semibold">
                  {ft(lang, 'splash.skip')}
                </button>
              </m.div>
            )}
          </AnimatePresence>

          {/* The splash logo, in its own layer, so its hand-off to the header is a shared layout move. */}
          {phase === 'splash' && (
            <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center">
              <SplashStack quick={quick} visible={false}>
                <m.div layoutId={reduce ? undefined : 'thali'} transition={MOVE} style={{ width: SPLASH_LOGO, height: SPLASH_LOGO }}>
                  <Thali size={SPLASH_LOGO} filled={ALL} assemble={!quick} label={t('app.name')} />
                </m.div>
              </SplashStack>
            </div>
          )}
        </LayoutGroup>
      </div>
    </div>
  );
}

/**
 * The splash column: logo slot, wordmark, tagline. Drawn twice with identical layout: once on the mint
 * (text visible, empty logo slot) and once on top (logo only, text invisible), so the logo lines up.
 */
function SplashStack({ quick, visible, children }: { quick: boolean; visible: boolean; children: React.ReactNode }) {
  const rise = (at: number) =>
    quick ? { initial: false as const } : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay: at, duration: 0.45, ease: [0.2, 0.8, 0.2, 1] as const } };
  return (
    <div className="flex flex-col items-center">
      {children}
      {/* Only the text is hidden in the logo layer's copy; `invisible` on the wrapper would hide the logo too. */}
      <m.p {...rise(WORDMARK_AT)} aria-hidden={visible ? undefined : true} className={`mt-7 text-[46px] leading-none font-extrabold tracking-[-0.045em] text-ink ${visible ? '' : 'invisible'}`}>
        {t('app.name')}
      </m.p>
      <m.p {...rise(TAGLINE_AT)} aria-hidden={visible ? undefined : true} className={`mt-3 text-[15px] font-medium text-leaf-muted ${visible ? '' : 'invisible'}`}>
        {/* TODO(i18n): the tagline is Hinglish in every language for now. */}
        {ft('en', 'splash.tagline')}
      </m.p>
    </div>
  );
}

'use client';

import { AnimatePresence, LazyMotion, MotionConfig, domMax, m } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isSetupDone } from '@/app/onboarding/draft-store';
import { HomeScreen } from '@/home/components/home-screen';
import { t } from '@/i18n';
import { ft } from '@/i18n/first-run';
import { FeaturesScreen } from './features/features-screen';
import { DEV } from '@/clock/clock';
import { introFontVar } from './intro-font';
import { NameScreen } from './screens';
import { EMPTY_PROFILE, loadProfile, saveProfile, type AgeRange, type FirstRunProfile } from './storage';
import { Thali, type BowlFill } from './thali';
import { BackButton } from './ui';
import { useVisualViewportVars } from './use-visual-viewport';
import { PlatePhoto } from './welcome/plate-photo';
import { WelcomeScreen } from './welcome/welcome-screen';

type Phase = 'boot' | 'splash' | 'language' | 'features' | 'name' | 'home';

// Splash timeline (ms). The full build runs once; returning users get the assembled logo, briefly.
const SPLASH_FULL_MS = 2800;
const SPLASH_QUICK_MS = 300;
const WORDMARK_AT = 0.5;
const TAGLINE_AT = 0.75;
const HEADER_LOGO = 42;

const fillOf = (n: number): BowlFill => [n >= 1, n >= 2, n >= 3];

/**
 * The household questions live at /onboarding, between the name screen and home. Its first question's
 * back arrow comes back here with ?at=name. Finishing it starts the week's setup (/plan, then
 * /groceries); see nav/flow.ts. Home sends an unfinished setup back to its step.
 */
const SETUP_URL = '/onboarding';
/** The splash plays once per page load: coming back to home from Your week or Groceries goes straight in. */
let splashShown = false;
function entryPhase(p: FirstRunProfile): Phase {
  const at = new URLSearchParams(window.location.search).get('at');
  if (!p.completed) return 'splash';
  if (at === 'name') return 'name';
  if (isSetupDone() && splashShown) return 'home';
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

/** Where onboarding leads. Restarting onboarding is a dev-only button on /plan. */
const PLAN_ROUTE = '/plan';

/** Development only: `/?intro` plays the intro again for someone already set up; nothing saved is lost. */
const replaying = () => DEV && new URLSearchParams(window.location.search).has('intro');

function Flow() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>('boot');
  const [quick, setQuick] = useState(false);
  const [profile, setProfile] = useState<FirstRunProfile>(EMPTY_PROFILE);
  const [filled, setFilled] = useState(0);
  const [turn, setTurn] = useState(0);
  const turnPlate = useCallback((by: 1 | -1) => setTurn((n) => n + by), []);
  const timers = useRef<number[]>([]);
  useVisualViewportVars();

  const later = useCallback((fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Read storage before the first client paint, so a returning user never sees the long intro start.
  useIsoLayoutEffect(() => {
    const p = loadProfile();
    setProfile(p);
    if (replaying()) {
      setPhase('splash');
      return;
    }
    const entry = entryPhase(p);
    setQuick(p.completed);
    setFilled(entry === 'name' ? 1 : p.completed ? (isSetupDone() ? 3 : 2) : 0);
    setPhase(entry);
  }, []);

  // Someone who left partway through the household questions goes back to them.
  const leaveSplash = useCallback(() => {
    if (replaying()) setPhase((ph) => (ph === 'splash' ? 'language' : ph));
    else if (profile.completed && !isSetupDone()) router.replace(SETUP_URL);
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
    router.prefetch(PLAN_ROUTE);
  }, [router]);

  useEffect(() => {
    if (phase === 'home') splashShown = true;
  }, [phase]);

  // Browser chrome follows the screen: dark for the intro, light again on leaving it.
  useEffect(() => {
    const chrome = (c: string) => document.querySelector('meta[name="theme-color"]')?.setAttribute('content', c);
    chrome(phase === 'home' ? '#efede7' : '#0b0b0a');
    return () => chrome('#efede7');
  }, [phase]);

  const update = (patch: Partial<FirstRunProfile>) => setProfile((p) => ({ ...p, ...patch }));
  const lang = profile.language;
  const onSplash = phase === 'boot' || phase === 'splash';

  const continueFromLanguage = () => {
    if (replaying()) window.history.replaceState(null, '', '/');
    saveProfile(profile);
    setFilled((n) => Math.max(n, 1));
    setPhase('features');
  };
  // Home. During an unfinished setup it sends the user back to that step instead.
  if (phase === 'home') return <HomeScreen />;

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

  // Returning users see the name in place at once.
  const rise = (at: number) =>
    quick ? { initial: false as const } : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { delay: at, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] as const } };

  return (
    <div lang={lang} className={`night ${introFontVar} fixed inset-x-0 top-0`} style={{ height: 'var(--vvh, 100dvh)', transform: 'translate3d(0, var(--vv-top, 0px), 0)' }}>
      <div className="relative mx-auto flex h-full w-full max-w-[430px] flex-col overflow-hidden">
        <PlatePhoto stage={onSplash ? 'splash' : phase === 'language' ? 'welcome' : 'gone'} turn={turn} quick={quick} />
          {!onSplash && phase !== 'language' && (
            <header className="relative z-30 flex h-[68px] shrink-0 items-center justify-between px-5">
              <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.12 }}>
                <BackButton label={ft(lang, 'back')} onClick={() => setPhase(phase === 'name' ? 'features' : 'language')} />
              </m.div>
              <m.div
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
                className="size-[42px]"
                role="img"
                aria-label={ft(lang, 'progress.label', { n: filled })}
              >
                <Thali size={HEADER_LOGO} filled={fillOf(filled)} />
              </m.div>
            </header>
          )}

          <AnimatePresence>
            {phase === 'language' && (
              <m.div key="language" className="absolute inset-0 z-10" exit={{ opacity: 0, transition: { duration: 0.22 } }}>
                <WelcomeScreen lang={lang} onPick={(language) => update({ language })} onTurn={turnPlate} onContinue={continueFromLanguage} />
              </m.div>
            )}
          </AnimatePresence>

          <main className="relative z-0 flex min-h-0 flex-1 flex-col">
            <AnimatePresence mode="wait">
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

          {/* The name over the thali photo, which then grows into the welcome screen. */}
          <AnimatePresence>
            {onSplash && (
              <m.div
                key="splash"
                className="absolute inset-0 z-20 flex flex-col items-center justify-end pb-[14vh]"
                exit={{ opacity: 0, transition: { duration: 0.3 } }}
                onClick={leaveSplash}
              >
                <m.p {...rise(WORDMARK_AT)} className="text-[54px] leading-none font-semibold tracking-[-0.06em]">{t('app.name')}</m.p>
                {/* TODO(i18n): the tagline is Hinglish in every language for now. */}
                <m.p {...rise(TAGLINE_AT)} className="mt-3 text-[15px] font-medium text-muted">{ft('en', 'splash.tagline')}</m.p>
                <button type="button" onClick={leaveSplash} className="sr-only focus:not-sr-only focus:absolute focus:bottom-6 focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-[14px] focus:font-semibold focus:text-paper">
                  {ft(lang, 'splash.skip')}
                </button>
              </m.div>
            )}
          </AnimatePresence>
      </div>
    </div>
  );
}

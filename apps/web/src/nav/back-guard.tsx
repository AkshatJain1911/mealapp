'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { isSetupDone } from '@/app/onboarding/draft-store';
import { loadProfile } from '@/first-run/storage';
import { appStore } from '@/store/app-store';
import { entryHref, isStale } from './flow';

/**
 * Back from home must not walk back into setup. The browser keeps every page of setup in its
 * history and can't drop them, so a move onto one that is behind the user (flow.ts `isStale`) is
 * passed straight on: Back continues to the entry before it, which leaves the app the way Back does
 * on an app's home screen. With nothing before it, the app stays where it should be (`entryHref`).
 *
 * The popstate listener is added when this module loads, before Next's router adds its own, and in
 * the capture phase, so it runs first and can keep the router from drawing the skipped page.
 */
type Router = ReturnType<typeof useRouter>;

let shown: string | null = null;
let router: Router | null = null;
let fallback = 0;
let leaving = false;

function staleHere(from: string | null): boolean {
  try {
    const onboarded = loadProfile().completed && isSetupDone();
    return isStale(new URL(window.location.href), { doc: appStore.getDoc(), onboarded, from });
  } catch {
    return false;
  }
}

/** Go one further back; if that goes nowhere, put the right page back in this entry. */
function skip(): void {
  const at = window.location.href;
  window.clearTimeout(fallback);
  window.history.back();
  fallback = window.setTimeout(() => {
    if (leaving || window.location.href !== at) return;
    router?.replace(entryHref(appStore.getDoc()));
  }, 600);
}

if (typeof window !== 'undefined') {
  window.addEventListener(
    'popstate',
    (e) => {
      window.clearTimeout(fallback);
      if (!staleHere(shown)) return;
      e.stopImmediatePropagation();
      skip();
    },
    true,
  );
  window.addEventListener('pagehide', () => { leaving = true; });
  window.addEventListener('pageshow', () => { leaving = false; });
}

export function BackGuard() {
  const pathname = usePathname();
  const r = useRouter();
  // A full page load onto a stale entry (Back into an entry from before a reload): hidden while skipping.
  const [cover, setCover] = useState(false);

  useEffect(() => {
    router = r;
  }, [r]);

  useEffect(() => {
    shown = pathname;
  }, [pathname]);

  useEffect(() => {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (nav?.type !== 'back_forward' || !staleHere(null)) return;
    queueMicrotask(() => setCover(true));
    skip();
    const t = window.setTimeout(() => setCover(false), 900);
    return () => clearTimeout(t);
  }, []);

  return cover ? <div aria-hidden="true" className="fixed inset-0 z-[100] bg-[#EFEDE7]" /> : null;
}

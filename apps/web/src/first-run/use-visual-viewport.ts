'use client';

import { useEffect } from 'react';

/**
 * iOS Safari doesn't resize the layout for the on-screen keyboard: it shrinks the visual viewport and
 * pans the page. The first-run shell is position: fixed and sized from --vvh / --vv-top, so it always
 * matches what is visible, and the Continue button sits right above the keyboard instead of under it.
 * Skipped while pinch-zoomed (scale > 1), so zooming in doesn't squeeze the layout.
 *
 * Reference-counted: Next keeps a route it navigated away from mounted but hidden, and that route's
 * cleanup can run after the next route's setup. The lock and the variables go only with the last user.
 */
let users = 0;

export function useVisualViewportVars(): void {
  useEffect(() => {
    const vv = window.visualViewport;
    const root = document.documentElement;
    users += 1;
    root.classList.add('app-locked');
    const release = () => {
      users -= 1;
      if (users > 0) return;
      root.classList.remove('app-locked');
      root.style.removeProperty('--vvh');
      root.style.removeProperty('--vv-top');
    };
    if (!vv) return release;
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (vv.scale > 1.01) {
          root.style.removeProperty('--vvh');
          root.style.removeProperty('--vv-top');
          return;
        }
        root.style.setProperty('--vvh', `${Math.round(vv.height)}px`);
        root.style.setProperty('--vv-top', `${Math.round(vv.offsetTop)}px`);
      });
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      cancelAnimationFrame(raf);
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
      release();
    };
  }, []);
}

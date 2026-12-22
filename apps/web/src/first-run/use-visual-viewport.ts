'use client';

import { useEffect } from 'react';

/**
 * iOS Safari doesn't resize the layout for the on-screen keyboard: it shrinks the visual viewport and
 * pans the page. The first-run shell is position: fixed and sized from --vvh / --vv-top, so it always
 * matches what is visible, and the Continue button sits right above the keyboard instead of under it.
 * Skipped while pinch-zoomed (scale > 1), so zooming in doesn't squeeze the layout.
 */
export function useVisualViewportVars(): void {
  useEffect(() => {
    const vv = window.visualViewport;
    const root = document.documentElement;
    root.classList.add('app-locked');
    if (!vv) return () => root.classList.remove('app-locked');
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
      root.classList.remove('app-locked');
      root.style.removeProperty('--vvh');
      root.style.removeProperty('--vv-top');
    };
  }, []);
}

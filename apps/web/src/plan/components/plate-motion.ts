/** Small motion helpers for the plates: the Web Animations API, and nothing at all under reduced motion. */

export const calm = (): boolean => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function animate(el: Element | null | undefined, frames: Keyframe[], duration: number, easing = 'cubic-bezier(.2,1.05,.35,1)'): Animation | null {
  if (!el || typeof el.animate !== 'function' || calm()) return null;
  return el.animate(frames, { duration, easing });
}

/** The centre of an element on screen. */
export function middleOf(el: Element): [number, number] {
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
}

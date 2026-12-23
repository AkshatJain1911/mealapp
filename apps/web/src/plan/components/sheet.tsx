'use client';

import { m, useDragControls, type PanInfo } from 'framer-motion';
import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { pt } from '@/i18n/plan';

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Props for the part of a sheet you can grab to swipe it down. */
export interface GrabProps {
  onPointerDown: (e: PointerEvent) => void;
  style: CSSProperties;
}

/**
 * A bottom sheet: slides up in 340ms over a backdrop that fades in over 200ms. Closes on Escape, a tap
 * on the backdrop, or a swipe down from its header. Focus moves in and is trapped; the page behind is
 * made inert by the screen. Render it inside AnimatePresence so it can slide out.
 */
export function Sheet({ label, onClose, className, style, children }: {
  label: string;
  onClose: () => void;
  className: string;
  style?: CSSProperties;
  children: (grab: GrabProps) => ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const controls = useDragControls();

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== 'Tab' || !ref.current) return;
    const items = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
    if (items.length === 0) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === ref.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 600) onClose();
  };

  const grab: GrabProps = {
    onPointerDown: (e) => controls.start(e),
    style: { touchAction: 'none' },
  };

  return (
    <div className="absolute inset-0 z-40">
      <m.button
        type="button"
        tabIndex={-1}
        aria-label={pt('close')}
        onClick={onClose}
        className="absolute inset-0 w-full border-0 bg-[rgba(20,20,15,0.55)]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.2 } }}
        exit={{ opacity: 0, transition: { duration: 0.2 } }}
      />
      <m.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className={`absolute inset-x-0 bottom-0 box-border outline-none ${className}`}
        style={style}
        initial={{ y: '100%' }}
        animate={{ y: 0, transition: { duration: 0.34, ease: [0.2, 0.85, 0.25, 1] } }}
        exit={{ y: '100%', transition: { duration: 0.24, ease: [0.4, 0, 1, 1] } }}
        drag="y"
        dragControls={controls}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 1 }}
        onDragEnd={onDragEnd}
      >
        {children(grab)}
      </m.div>
    </div>
  );
}

export function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button
      type="button"
      onClick={onClose}
      onPointerDown={(e) => e.stopPropagation()}
      aria-label={pt('close')}
      className="flex size-11 shrink-0 items-center justify-center rounded-full border-0 bg-card"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6 6l12 12M18 6 6 18" stroke="var(--color-ink)" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </button>
  );
}

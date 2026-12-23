'use client';

import { m } from 'framer-motion';
import type { ReactNode, Ref } from 'react';
import { displayFont } from './display-font';

/** A screen: scrolling content above, the primary action pinned to the bottom (and above the keyboard). */
export function Screen({ children, footer, as = 'section', onSubmit, delay = 0, scroll = true }: {
  children: ReactNode;
  footer: ReactNode;
  as?: 'section' | 'form';
  onSubmit?: () => void;
  delay?: number;
  /** false: the content fills the space itself (the feature carousel scales to fit instead of scrolling). */
  scroll?: boolean;
}) {
  const Tag = as === 'form' ? m.form : m.section;
  return (
    <Tag
      className="flex min-h-0 flex-1 flex-col"
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0, transition: { duration: 0.24, delay, ease: [0.2, 0.8, 0.2, 1] } }}
      exit={{ opacity: 0, x: -18, transition: { duration: 0.16, ease: 'easeIn' } }}
      {...(as === 'form' ? { noValidate: true, onSubmit: (e: React.FormEvent) => { e.preventDefault(); onSubmit?.(); } } : {})}
    >
      <div className={scroll ? 'min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-3 pb-6' : 'flex min-h-0 flex-1 flex-col overflow-hidden px-5 pt-3 pb-2'}>{children}</div>
      <div className="px-5 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>
    </Tag>
  );
}

export function Heading({ children, ref, className = '' }: { children: ReactNode; ref?: Ref<HTMLHeadingElement>; className?: string }) {
  return (
    <h1 ref={ref} tabIndex={-1} className={`font-extrabold tracking-[-0.035em] text-ink focus:outline-none ${displayFont} ${className}`}>
      {children}
    </h1>
  );
}

export function PrimaryButton({ children, disabled, type = 'button', onClick }: {
  children: ReactNode;
  disabled?: boolean;
  type?: 'button' | 'submit';
  onClick?: () => void;
}) {
  return (
    <m.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      whileTap={disabled ? undefined : { scale: 0.98 }}
      className={`grid h-[60px] w-full place-items-center rounded-[22px] text-[18px] font-bold ${disabled ? 'glass text-ink/50' : 'brass'}`}
    >
      {children}
    </m.button>
  );
}

/** A choice tile or chip: a real radio input inside a label that presses to 0.97. */
export function Choice({ name, value, checked, onSelect, className, children }: {
  name: string;
  value: string;
  checked: boolean;
  onSelect: () => void;
  className: string;
  children: ReactNode;
}) {
  return (
    <m.label
      whileTap={{ scale: 0.97 }}
      // whileTap makes its element a tab stop; the radio inside is the one to focus.
      tabIndex={-1}
      className={`cursor-pointer select-none has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${className}`}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onSelect} onClick={checked ? onSelect : undefined} className="sr-only" />
      {children}
    </m.label>
  );
}

export function BackButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <m.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.94 }}
      aria-label={label}
      className="grid size-11 place-items-center rounded-[16px] glass text-ink"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </m.button>
  );
}

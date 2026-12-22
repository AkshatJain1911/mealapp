import type { ReactNode } from 'react';
import { useI18n } from '@/i18n/use-i18n';

const PATHS = {
  back: <path d="m14.5 6-6 6 6 6" />,
  forward: <path d="M5 12h14m-6-6 6 6-6 6" />,
  chevron: <path d="m9.5 6 6 6-6 6" />,
  check: <path d="m5.5 12.5 4.5 4.5 8.5-10" />,
  plus: <path d="M12 5.5v13M5.5 12h13" />,
  minus: <path d="M5.5 12h13" />,
  cross: <path d="m6.5 6.5 11 11m0-11-11 11" />,
  people: <><circle cx="10" cy="8" r="3.5" /><circle cx="17.5" cy="9.5" r="2.5" /><path d="M4 19v-1a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v1" /></>,
} satisfies Record<string, ReactNode>;

export function Icon({ name, className = 'size-6' }: { name: keyof typeof PATHS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      {PATHS[name]}
    </svg>
  );
}

/** The small spaced capitals used for labels throughout the design. */
export function Label({ children, className = 'text-muted' }: { children: ReactNode; className?: string }) {
  return <span className={`small-label block text-[0.6875rem] font-semibold uppercase tracking-[0.1em] ${className}`}>{children}</span>;
}

export function TopBar({ step, total, onBack, onSkip }: { step?: number; total: number; onBack?: (() => void) | undefined; onSkip?: (() => void) | undefined }) {
  const { t } = useI18n();
  return (
    <header>
      <div className="grid h-11 grid-cols-[1fr_auto_1fr] items-center">
        {onBack ? (
          <button type="button" onClick={onBack} aria-label={t('nav.back')} className="grid size-11 place-items-center rounded-full bg-card active:bg-track">
            <Icon name="back" className="size-5" />
          </button>
        ) : <span />}
        {step ? <Label>{t('nav.step', { n: step, total })}</Label> : <span />}
        {onSkip && (
          <button type="button" onClick={onSkip} className="-mr-3 h-11 justify-self-end px-3 text-[0.9375rem] font-medium text-muted">
            {t('nav.skip')}
          </button>
        )}
      </div>
      {step && (
        <div className="mt-5 flex gap-1.5" aria-hidden>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`h-1 flex-1 rounded-full ${i < step ? 'bg-ink' : 'bg-track'}`} />
          ))}
        </div>
      )}
    </header>
  );
}

export function PrimaryButton({ children, disabled }: { children: ReactNode; disabled?: boolean }) {
  return (
    <button type="submit" disabled={disabled} className="flex h-[3.625rem] w-full items-center justify-center gap-3 rounded-full bg-ink text-base font-semibold text-paper active:opacity-85 disabled:bg-track disabled:text-muted">
      {children}
      <Icon name="forward" className="size-5" />
    </button>
  );
}

/** A selectable card backed by a real radio or checkbox, so keyboards and screen readers get it free. */
export function Choice({ type, name, label, hint, checked, onChange }: {
  type: 'radio' | 'checkbox'; name: string; label: string; hint?: string; checked: boolean; onChange: () => void;
}) {
  return (
    <label className="relative flex min-h-[3.75rem] cursor-pointer items-center gap-4 rounded-3xl bg-card px-5 py-3.5 has-checked:bg-leaf has-checked:text-leaf-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">
      <input type={type} name={name} checked={checked} onChange={onChange} className="peer absolute inset-0 cursor-pointer opacity-0" />
      <span className="flex-1">
        <span className="block font-semibold">{label}</span>
        {hint && <span className={`mt-0.5 block text-sm ${checked ? 'text-leaf-muted' : 'text-muted'}`}>{hint}</span>}
      </span>
      <span aria-hidden className={`grid size-6 shrink-0 place-items-center ${type === 'radio' ? 'rounded-full' : 'rounded-lg'} ${checked ? 'bg-leaf-ink text-leaf' : 'border-2 border-track'}`}>
        {checked && <Icon name="check" className="size-4" />}
      </span>
    </label>
  );
}

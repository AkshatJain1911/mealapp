import Image, { type StaticImageData } from 'next/image';
import type { ReactNode } from 'react';
import { useI18n } from '@/i18n/use-i18n';

const PATHS = {
  back: <path d="m14.5 6-6 6 6 6" />,
  forward: <path d="M5 12h14m-6-6 6 6-6 6" />,
  check: <path d="m5.5 12.5 4.5 4.5 8.5-10" />,
  plus: <path d="M12 5.5v13M5.5 12h13" />,
  minus: <path d="M5.5 12h13" />,
  cross: <path d="m6.5 6.5 11 11m0-11-11 11" />,
  budget: <path d="M7 4.5h10M7 9h10M7 4.5h3.5a4.5 4.5 0 0 1 0 9H7l7 6.5" />,
  order_less: <><path d="M4 9.5h16l-1.4 9.2a1.5 1.5 0 0 1-1.5 1.3H6.900a1.5 1.5 0 0 1-1.5-1.3zM3 9.500h18M8 9.500 9.500 5h5L16 9.500" /><path d="m9.800 12.800 4.400 4.400m0-4.400-4.400 4.400" /></>,
  decide: <><rect x="4" y="5.500" width="16" height="14.500" rx="3" /><path d="M4 10.500h16M8.500 3.500v3.500M15.500 3.500v3.500m-6.500 8.500 2.200 2.200 4-4.200" /></>,
  cook: <><path d="M5 11h14v5.500a3.500 3.500 0 0 1-3.500 3.500h-7A3.500 3.500 0 0 1 5 16.500zM2.500 11h19M9 7.500c-1-1.500 1-2 0-3.500M14 7.500c-1-1.500 1-2 0-3.500" /></>,
  groceries: <><path d="M3 4.500h2.200l2 11h10.300l2-8H6" /><circle cx="8.500" cy="19.300" r="1.200" /><circle cx="16" cy="19.300" r="1.200" /></>,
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
          <button type="button" onClick={onBack} aria-label={t('nav.back')} className="grid size-11 place-items-center glass rounded-full active:opacity-70">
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
            <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-track">
              {i < step && <span className={`block h-full rounded-full bg-ink ${i === step - 1 ? 'bar-in' : ''}`} />}
            </span>
          ))}
        </div>
      )}
    </header>
  );
}

export function PrimaryButton({ children, disabled }: { children: ReactNode; disabled?: boolean }) {
  return (
    <button type="submit" disabled={disabled} className="flex h-[3.625rem] w-full items-center justify-center gap-3 rounded-full bg-coriander text-base font-bold text-coriander-ink transition-transform active:scale-[0.98] disabled:bg-track disabled:text-muted">
      {children}
      <Icon name="forward" className="size-5" />
    </button>
  );
}

const cardLook = 'glass transition-colors duration-200 has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-white';

function Tick({ round, checked }: { round: boolean; checked: boolean }) {
  return (
    <span aria-hidden className={`grid size-6 shrink-0 place-items-center ${round ? 'rounded-full' : 'rounded-lg'} ${checked ? 'tick-in bg-paper text-ink' : 'border-2 border-ink/30'}`}>
      {checked && <Icon name="check" className="size-4" />}
    </span>
  );
}

/** A plate that swells and turns when its choice is picked. No photo yet: an empty plate. */
function Plate({ photo, checked, sizes, className }: { photo: StaticImageData | undefined; checked: boolean; sizes: string; className: string }) {
  return (
    <span aria-hidden className={`pointer-events-none block rounded-full transition-transform duration-500 ease-[cubic-bezier(0.3,1.5,0.5,1)] motion-reduce:transition-none ${checked ? 'scale-[1.14] rotate-[24deg]' : ''} ${className}`}>
      {photo ? <Image src={photo} alt="" sizes={sizes} className="size-full rounded-full" draggable={false} loading="eager" />
        : <span className={`block size-full rounded-full border-2 ${checked ? 'border-paper/15 bg-paper/5' : 'border-ink/15 bg-ink/5'}`}><span className={`block size-full scale-[0.7] rounded-full border-2 ${checked ? 'border-paper/10' : 'border-ink/10'}`} /></span>}
    </span>
  );
}

interface ChoiceProps { type: 'radio' | 'checkbox'; name: string; label: string; hint?: string; checked: boolean; onChange: () => void }

/** A selectable row backed by a real radio or checkbox, so keyboards and screen readers get it free. */
export function Choice({ type, name, label, hint, checked, onChange, photo }: ChoiceProps & { photo?: StaticImageData | undefined }) {
  return (
    <label className="relative flex min-h-[5.5rem] cursor-pointer items-center gap-4 rounded-[1.75rem] px-4 py-3">
      <input type={type} name={name} checked={checked} onChange={onChange} className="peer absolute inset-0 cursor-pointer opacity-0" />
      <Plate photo={photo} checked={checked} sizes="64px" className="size-16 shrink-0" />
      <span className="flex-1">
        <span className="block text-[1.0625rem] font-bold tracking-[-0.02em]">{label}</span>
        {hint && <span className={`mt-0.5 block text-sm leading-snug ${checked ? 'text-paper/70' : 'text-muted'}`}>{hint}</span>}
      </span>
      <Tick round={type === 'radio'} checked={checked} />
    </label>
  );
}
/** The card around a Choice, which may hold more once it is chosen. */
export const choiceCard = `rounded-[1.75rem] ${cardLook}`;

/** A tile in a two-column grid: a plate rising from its corner, or an icon. `wide` takes the full row. */
export function Tile({ type, name, label, hint, checked, onChange, photo, icon, wide, i }: ChoiceProps & {
  photo?: StaticImageData | undefined; icon?: keyof typeof PATHS; wide?: boolean; /** Place in the grid, for the staggered entrance. */ i: number;
}) {
  const size = icon ? 'min-h-[9rem]' : wide ? 'min-h-[7.5rem]' : 'min-h-[11.5rem]';
  return (
    <label style={{ '--i': i } as React.CSSProperties} className={`tile-in relative isolate flex cursor-pointer flex-col overflow-hidden rounded-[1.75rem] p-4 active:scale-[0.98] ${size} ${wide ? 'col-span-2' : ''} ${cardLook}`}>
      <input type={type} name={name} checked={checked} onChange={onChange} className="absolute inset-0 z-10 cursor-pointer opacity-0" />
      {icon && <Icon name={icon} className="mb-auto size-8" />}
      {icon && <span className="absolute top-4 right-4"><Tick round={type === 'radio'} checked={checked} /></span>}
      <span className={`${icon ? 'mt-5' : ''} ${wide && !icon ? 'max-w-[calc(100%-8.5rem)]' : ''}`}>
        <span className="block text-[1.0625rem] leading-tight font-bold tracking-[-0.02em] wrap-anywhere [&:is(:lang(ta),:lang(te),:lang(kn))]:text-[0.875rem] [&:is(:lang(ta),:lang(te),:lang(kn))]:leading-snug">{label}</span>
        {hint && <span className={`mt-1 block text-[0.8125rem] leading-snug ${checked ? 'text-paper/70' : 'text-muted'}`}>{hint}</span>}
      </span>
      {/* The gap keeps long text clear of the plate. */}
      {!icon && <span className={`mt-auto ${wide ? 'pt-3' : 'pt-9'}`}><Tick round={type === 'radio'} checked={checked} /></span>}
      {!icon && <Plate photo={photo} checked={checked} sizes="128px" className={`absolute -z-[1] ${wide ? 'top-1/2 right-1 -mt-[4.25rem] size-34' : '-right-5 -bottom-9 size-30'}`} />}
    </label>
  );
}

import Image, { type StaticImageData } from 'next/image';
import type { ReactNode } from 'react';
import type { OnboardingDraft } from '@mealapp/core';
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

export function TopBar({ step, total, onBack }: { step?: number; total: number; onBack?: (() => void) | undefined }) {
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
      </div>
      {step && (
        <div className="mt-4 flex gap-1.5" aria-hidden>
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
    <button type="submit" disabled={disabled} className="flex h-14 w-full items-center justify-center gap-3 rounded-full bg-coriander text-base font-bold text-coriander-ink transition-transform active:scale-[0.98] disabled:bg-track disabled:text-muted">
      {children}
      <Icon name="forward" className="size-5" />
    </button>
  );
}

export interface StepProps {
  draft: OnboardingDraft;
  /** Saves the answered draft and moves on. */
  onAnswer: (d: OnboardingDraft) => void;
  submitLabel: string;
}

export function StepForm({ title, body, valid = true, submitLabel, onSubmit, children }: {
  title: string; body: string; valid?: boolean; submitLabel: string; onSubmit: () => void; children: ReactNode;
}) {
  return (
    <form className="flex flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); if (valid) onSubmit(); }}>
      <h1 tabIndex={-1} data-step-title className="mt-6 max-w-[19rem] text-[1.625rem] font-semibold leading-[1.14] tracking-[-0.045em] text-balance outline-none">{title}</h1>
      <p className="mt-2 text-sm leading-normal text-muted">{body}</p>
      <div className="mt-5 flex-1">{children}</div>
      <div className="sticky bottom-0 z-20 -mx-5 bg-linear-to-t from-paper from-75% to-transparent px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-6">
        <PrimaryButton disabled={!valid}>{submitLabel}</PrimaryButton>
      </div>
    </form>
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

/** A plate that swells and turns when its choice is picked. */
function Plate({ photo, checked, sizes, className }: { photo: StaticImageData; checked: boolean; sizes: string; className: string }) {
  return (
    <span aria-hidden className={`pointer-events-none block rounded-full transition-transform duration-500 ease-[cubic-bezier(0.3,1.5,0.5,1)] motion-reduce:transition-none ${checked ? 'scale-[1.14] rotate-[24deg]' : ''} ${className}`}>
      <Image src={photo} alt="" sizes={sizes} className="size-full rounded-full" draggable={false} loading="eager" />
    </span>
  );
}

interface ChoiceProps { type: 'radio' | 'checkbox'; name: string; label: string; hint?: string; checked: boolean; onChange: () => void }

/** A selectable row backed by a real radio or checkbox, so keyboards and screen readers get it free. */
export function Choice({ type, name, label, hint, checked, onChange, photo }: ChoiceProps & { photo: StaticImageData }) {
  return (
    <label className="relative flex min-h-[5.5rem] cursor-pointer items-center gap-4 rounded-[1.75rem] px-4 py-3">
      <input type={type} name={name} checked={checked} onChange={onChange} className="peer absolute inset-0 cursor-pointer opacity-0" />
      <Plate photo={photo} checked={checked} sizes="64px" className="size-16 shrink-0" />
      <span className="flex-1">
        <span className="block text-base font-bold tracking-[-0.02em]">{label}</span>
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
  photo?: StaticImageData; icon?: keyof typeof PATHS; wide?: boolean; /** Place in the grid, for the staggered entrance. */ i: number;
}) {
  if (icon) return <IconTile {...{ type, name, label, checked, onChange, icon, i }} {...(hint && { hint })} wide={wide ?? false} />;
  const size = wide ? 'min-h-[7.5rem]' : 'min-h-[11rem]';
  return (
    <label style={{ '--i': i } as React.CSSProperties} className={`tile-in relative isolate flex cursor-pointer flex-col overflow-hidden rounded-[1.75rem] p-4 active:scale-[0.98] ${size} ${wide ? 'col-span-2' : ''} ${cardLook}`}>
      <input type={type} name={name} checked={checked} onChange={onChange} className="absolute inset-0 z-10 cursor-pointer opacity-0" />
      <span className={wide ? 'max-w-[calc(100%-8.5rem)]' : ''}>
        <span className="block text-base leading-tight font-bold tracking-[-0.02em] wrap-anywhere [&:is(:lang(ta),:lang(te),:lang(kn))]:text-[0.875rem] [&:is(:lang(ta),:lang(te),:lang(kn))]:leading-snug">{label}</span>
        {hint && <span className={`mt-1 block text-[0.8125rem] leading-snug ${checked ? 'text-paper/70' : 'text-muted'}`}>{hint}</span>}
      </span>
      {/* The gap keeps long text clear of the plate. */}
      <span className={`mt-auto ${wide ? 'pt-3' : 'pt-9'}`}><Tick round={type === 'radio'} checked={checked} /></span>
      {photo && <Plate photo={photo} checked={checked} sizes="128px" className={`absolute -z-[1] ${wide ? 'top-1/2 right-1 -mt-[4.25rem] size-34' : '-right-5 -bottom-9 size-30'}`} />}
    </label>
  );
}

/** A small tile whose icon acts out its choice when picked: the coin flips, the trolley rolls in (globals.css). */
function IconTile({ type, name, label, hint, checked, onChange, icon, wide, i }: ChoiceProps & { icon: keyof typeof PATHS; wide: boolean; i: number }) {
  return (
    <label style={{ '--i': i } as React.CSSProperties} className={`tile-in relative flex cursor-pointer gap-3 rounded-3xl p-3.5 transition-transform active:scale-[0.96] ${wide ? 'col-span-2 items-center' : 'min-h-[9.5rem] flex-col justify-between'} ${cardLook}`}>
      <input type={type} name={name} checked={checked} onChange={onChange} className="absolute inset-0 z-10 cursor-pointer opacity-0" />
      <span aria-hidden className={`relative grid size-11 shrink-0 place-items-center rounded-full transition-colors duration-200 ${checked ? 'bg-coriander text-coriander-ink' : 'bg-ink/10'}`}>
        {checked && <span className="ring-out absolute inset-0 rounded-full border-2 border-coriander" />}
        <span className={checked ? `act-${icon}` : ''}><Icon name={icon} className="size-[1.375rem]" /></span>
      </span>
      <span className="flex-1 content-end">
        <span className="block text-[0.9375rem] leading-tight font-semibold tracking-[-0.02em] wrap-anywhere [&:is(:lang(ta),:lang(te),:lang(kn))]:text-[0.8125rem] [&:is(:lang(ta),:lang(te),:lang(kn))]:leading-snug">{label}</span>
        {hint && <span className={`mt-1 block text-xs leading-snug ${checked ? 'text-paper/70' : 'text-muted'}`}>{hint}</span>}
      </span>
      <span className={wide ? '' : 'absolute top-3.5 right-3.5'}><Tick round checked={checked} /></span>
    </label>
  );
}

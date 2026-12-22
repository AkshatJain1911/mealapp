import type { OnboardingDraft, OnboardingStepId } from '@mealapp/core';
import { formatPaise } from '@/i18n';
import { useI18n } from '@/i18n/use-i18n';
import { Icon, Label, PrimaryButton } from './ui';

export function Summary({ draft, onEdit, onContinue }: { draft: OnboardingDraft; onEdit: (step: OnboardingStepId) => void; onContinue: () => void }) {
  const { t, people } = useI18n();
  const size = draft.members?.length ?? 0;
  const perPerson = draft.budget_per_person_weekly_paise ?? 0;
  const vegDays = (draft.veg_days ?? []).map((d) => t(`day.${d}`)).join(', ');
  const rows: { step: OnboardingStepId; label: string; value: string; note?: string }[] = [
    { step: 'goals', label: t('done.goals'), value: draft.goals?.length ? draft.goals.map((g) => t(`goals.${g}`)).join(', ') : t('done.goals.none') },
    { step: 'members', label: t('done.members'), value: people(size) },
    { step: 'budget', label: t('done.per_person'), value: formatPaise(perPerson) },
    { step: 'diet', label: t('done.diet'), value: draft.diet ? t(`diet.${draft.diet}`) : '', ...(vegDays && { note: t('done.diet.veg_days', { days: vegDays }) }) },
    { step: 'slots', label: t('done.slots'), value: (draft.slots ?? []).map((s) => t(`slots.${s}`)).join(', ') },
  ];
  return (
    <form onSubmit={(e) => { e.preventDefault(); onContinue(); }}>
      <h1 tabIndex={-1} data-step-title className="mt-8 text-[1.875rem] font-bold leading-[1.2] tracking-[-0.03em] outline-none">{t('done.title')}</h1>
      <p className="mt-3 text-[0.9375rem] leading-normal text-muted">{t('done.body')}</p>
      <div className="mt-8 rounded-[1.75rem] bg-leaf p-6 text-leaf-ink">
        <Label className="text-leaf-muted">{t('done.budget')}</Label>
        <p className="mt-2 text-[2.75rem] font-bold leading-none tracking-[-0.04em] tabular-nums">{formatPaise(perPerson * size)}</p>
        <p className="mt-3 text-[0.9375rem] text-leaf-muted">{t('done.budget.detail', { amount: formatPaise(perPerson), people: people(size) })}</p>
      </div>
      <ul className="mt-4 divide-y divide-paper overflow-hidden rounded-3xl bg-card">
        {rows.map((r) => (
          <li key={r.step}>
            <button type="button" onClick={() => onEdit(r.step)} className="flex w-full items-center gap-3 px-5 py-3.5 text-left active:bg-paper">
              <span className="flex-1">
                <span className="block text-sm text-muted">{r.label}</span>
                <span className="mt-0.5 block font-semibold">{r.value}</span>
                {r.note && <span className="mt-0.5 block text-sm text-muted">{r.note}</span>}
              </span>
              <Icon name="chevron" className="size-5 shrink-0 text-muted" />
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-center text-sm text-muted">{t('done.saved')}</p>
      <div className="sticky bottom-0 -mx-6 bg-linear-to-t from-paper from-75% to-transparent px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6">
        <PrimaryButton>{t('done.continue')}</PrimaryButton>
      </div>
    </form>
  );
}

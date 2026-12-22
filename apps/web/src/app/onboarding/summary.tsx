import type { OnboardingDraft, OnboardingStepId } from '@mealapp/core';
import { formatPaise, people, t } from '@/i18n';
import { STATE_NAMES } from '@/i18n/states';
import { Icon, Label } from './ui';

export function Summary({ draft, onEdit }: { draft: OnboardingDraft; onEdit: (step: OnboardingStepId) => void }) {
  const size = draft.members?.length ?? 0;
  const perPerson = draft.budget_per_person_weekly_paise ?? 0;
  const rows: { step: OnboardingStepId; label: string; value: string }[] = [
    { step: 'members', label: t('done.members'), value: people(size) },
    { step: 'budget', label: t('done.per_person'), value: formatPaise(perPerson) },
    { step: 'home_state', label: t('done.home_state'), value: draft.home_state ? STATE_NAMES[draft.home_state] : t('done.home_state.none') },
    { step: 'diet', label: t('done.diet'), value: draft.diet ? t(`diet.${draft.diet}`) : '' },
    { step: 'cuisines', label: t('done.cuisines'), value: draft.cuisines?.length ? draft.cuisines.map((c) => t(`cuisines.${c}`)).join(', ') : t('cuisines.all') },
    { step: 'slots', label: t('done.slots'), value: (draft.slots ?? []).map((s) => t(`slots.${s}`)).join(', ') },
  ];
  return (
    <div className="pb-8">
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
              </span>
              <Icon name="chevron" className="size-5 shrink-0 text-muted" />
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-center text-sm text-muted">{t('done.saved')}</p>
    </div>
  );
}

import { householdFromDraft, type Household } from '@mealapp/core';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { useDraft } from '@/app/onboarding/draft-store';
import { LOCAL } from './household';

/** The household the onboarding answers describe. null while hydrating, and while sending unfinished setups back to the start. */
export function useHousehold(): Household | null {
  const router = useRouter();
  const draft = useDraft();
  const household = useMemo(() => (draft ? householdFromDraft(draft, LOCAL) : null), [draft]);
  const unfinished = draft !== null && household === null;
  useEffect(() => {
    if (unfinished) router.replace('/');
  }, [unfinished, router]);
  return household;
}

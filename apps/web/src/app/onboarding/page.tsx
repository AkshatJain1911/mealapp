import { Suspense } from 'react';
import { Onboarding, OnboardingShell } from './onboarding';

export default function OnboardingPage() {
  return (
    <Suspense fallback={<OnboardingShell />}>
      <Onboarding />
    </Suspense>
  );
}

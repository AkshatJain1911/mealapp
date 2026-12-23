import { Suspense } from 'react';
import { WantScreen } from '@/wants/components/want-screen';

// "Want something specific?": opened from home. ?food=fish and ?way=protein open a result directly.
export default function WantPage() {
  return (
    <Suspense fallback={null}>
      <WantScreen />
    </Suspense>
  );
}

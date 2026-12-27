import type { Viewport } from 'next';
import { Suspense } from 'react';
import { WantScreen } from '@/wants/components/want-screen';

// "Want something specific?": opened from home. ?food=fish and ?way=protein open a result directly.
/** The one cream page: the browser's bar matches it. */
export const viewport: Viewport = { themeColor: '#efede7' };

export default function WantPage() {
  return (
    <Suspense fallback={null}>
      <WantScreen />
    </Suspense>
  );
}

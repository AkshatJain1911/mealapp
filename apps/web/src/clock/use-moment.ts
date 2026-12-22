import { useSyncExternalStore } from 'react';
import { getMoment, subscribeClock, type Moment } from './clock';

/** Now, in IST. Null on the server and during hydration. Re-renders as the minutes pass. */
export function useMoment(): Moment | null {
  return useSyncExternalStore(subscribeClock, getMoment, () => null);
}

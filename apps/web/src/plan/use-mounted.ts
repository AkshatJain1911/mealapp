import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/** False on the server and during hydration, true after: gate anything that reads localStorage. */
export function useMounted(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

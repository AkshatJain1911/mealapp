import { useSyncExternalStore } from 'react';
import { appStore } from './app-store';
import type { AppDoc } from './doc';

const serverSnapshot = () => null;

/** The shared document. Null on the server and during hydration; screens render after mount. */
export function useAppDoc(): AppDoc | null {
  return useSyncExternalStore(appStore.subscribe, appStore.getDoc, serverSnapshot);
}

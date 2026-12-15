import { useSyncExternalStore } from 'react';

// Hydration uses the server snapshot. Later client mounts can render immediately.
const subscribe = () => () => undefined;
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function useHydrated() {
  return useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
}

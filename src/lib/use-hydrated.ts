import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False on the server and while React takes over the server's HTML, true after
 * that. A component that only ever renders in the browser gets true right away.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

import { useSyncExternalStore } from "react";

import { familyStore, type FamilyState } from "./family-store";

/** The children this device remembers. */
export function useFamily(): FamilyState {
  return useSyncExternalStore(familyStore.subscribe, familyStore.getState, familyStore.getServerState);
}

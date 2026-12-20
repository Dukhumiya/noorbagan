/**
 * Whether a new version of the app is waiting. Set only by register-sw.ts and read
 * only in the Parent Area: children never hear about updates.
 */
export interface UpdateState {
  updateReady: boolean;
}

const INITIAL: UpdateState = { updateReady: false };
let state: UpdateState = INITIAL;
const listeners = new Set<() => void>();

export const updateStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getState: (): UpdateState => state,
  getServerState: (): UpdateState => INITIAL,
};

export function setUpdateReady(updateReady: boolean): void {
  if (state.updateReady === updateReady) return;
  state = { updateReady };
  for (const listener of listeners) listener();
}

export function resetUpdateStore(): void {
  setUpdateReady(false);
}

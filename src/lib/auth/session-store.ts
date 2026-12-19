import type { Session } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";

/** The parent's sign-in on this device. Children never sign in. */
export interface SessionState {
  ready: boolean;
  session: Session | null;
}

const SERVER_STATE: SessionState = { ready: false, session: null };
let state: SessionState = SERVER_STATE;
const listeners = new Set<() => void>();
let started = false;

export const sessionStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getState: (): SessionState => state,
  getServerState: (): SessionState => SERVER_STATE,
};

/**
 * The app's single auth listener. `onParentArrived` runs once each time a parent's
 * session appears on the device, not on token refreshes.
 */
export function startSession(onParentArrived: () => void): void {
  if (started || typeof window === "undefined") return;
  started = true;
  let knownUserId: string | undefined;

  supabase.auth.onAuthStateChange((event, session) => {
    state = { ready: true, session };
    for (const listener of listeners) listener();

    const userId = session?.user.id;
    const arrived = event === "SIGNED_IN" || event === "INITIAL_SESSION";
    // Deferred: Supabase calls made inside this callback would wait on themselves.
    if (arrived && userId !== undefined && userId !== knownUserId) window.setTimeout(onParentArrived, 0);
    knownUserId = userId;
  });
}

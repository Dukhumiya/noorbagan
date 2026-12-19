import { useSyncExternalStore } from "react";

import { audioManager } from "./audio-manager";

/** The device's sound on/off choice, kept in step with the audio manager. */
export function useMuted(): boolean {
  return useSyncExternalStore(audioManager.subscribe, audioManager.isMuted, () => false);
}

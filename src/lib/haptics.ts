/**
 * Touch feel: one short, light vibration when a child taps the right thing.
 * Wrong taps never vibrate, and phones without vibration simply do nothing.
 */

export const CORRECT_TAP_MS = 12;

interface Vibrating {
  vibrate?: (pattern: number) => boolean;
}

/** Returns true when the phone was asked to vibrate. */
export function tapCorrect(device: Vibrating | undefined = globalThis.navigator): boolean {
  if (!device || typeof device.vibrate !== "function") return false;
  try {
    return device.vibrate(CORRECT_TAP_MS);
  } catch {
    return false;
  }
}

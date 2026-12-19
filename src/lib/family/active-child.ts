/** Which child is using the app right now. It lasts until the app is closed. */
const ACTIVE_CHILD_KEY = "nb:active-child";

export function getActiveChildId(): string | null {
  try {
    return window.sessionStorage.getItem(ACTIVE_CHILD_KEY);
  } catch {
    return null;
  }
}

export function setActiveChildId(id: string): void {
  try {
    window.sessionStorage.setItem(ACTIVE_CHILD_KEY, id);
  } catch {
    // Without storage the picker simply shows again.
  }
}

export function clearActiveChild(): void {
  try {
    window.sessionStorage.removeItem(ACTIVE_CHILD_KEY);
  } catch {
    // Nothing to clear.
  }
}

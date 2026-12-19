/**
 * Installing the app on the home screen. The hint is shown once, in the Parent Area only.
 */

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const HINT_KEY = "nb:install-hint-seen";
let waiting: InstallPromptEvent | null = null;
let listening = false;

/** Keeps the browser's install offer for later, since it arrives before any screen asks. */
export function listenForInstallOffer(): void {
  if (listening) return;
  listening = true;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    waiting = event as InstallPromptEvent;
  });
  window.addEventListener("appinstalled", () => {
    waiting = null;
  });
}

export function canOfferInstall(): boolean {
  return waiting !== null;
}

/** Opens the browser's own install question. True when the parent accepted. */
export async function offerInstall(): Promise<boolean> {
  const offer = waiting;
  if (!offer) return false;
  waiting = null;
  await offer.prompt();
  return (await offer.userChoice).outcome === "accepted";
}

export function isInstalled(): boolean {
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return standalone || window.matchMedia("(display-mode: standalone)").matches;
}

export function hasSeenInstallHint(): boolean {
  try {
    return localStorage.getItem(HINT_KEY) === "1";
  } catch {
    return true;
  }
}

export function markInstallHintSeen(): void {
  try {
    localStorage.setItem(HINT_KEY, "1");
  } catch {
    // Private mode: the hint may show again, which is harmless.
  }
}

/**
 * The only place the offline service worker is registered.
 * It never registers in development, inside an iframe or on a Lovable preview host,
 * and `?sw=off` switches it off on any host.
 *
 * A new version never takes over by itself: it waits until the parent taps the button
 * in the Parent Area (`applyUpdate`) or the app is fully closed and opened again.
 */
import { setUpdateReady } from "./update-store";

const SW_PATH = "/sw.js";
/** The same cache the worker's page route reads, so a saved page opens offline. */
const PAGES_CACHE = "nb-pages";
const SHELL_PAGES = ["/", "/profiles", "/home", "/parent", "/meal"];
const PAGES_NOT_KEPT = ["/dev/voice", "/reset-password"];
const PREVIEW_LABEL = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;
const PREVIEW_DOMAINS = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"];

function isPreviewHost(hostname: string): boolean {
  const label = hostname.split(".")[0] ?? "";
  if (PREVIEW_DOMAINS.some((domain) => hostname.endsWith(domain))) {
    if (PREVIEW_LABEL.test(label)) return true;
    if (/^project--.+-dev$/.test(label)) return true;
  }
  const projectHosts = ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"];
  return projectHosts.some((host) => hostname === host || hostname.endsWith(`.${host}`));
}

function inIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

async function unregisterAppWorkers(): Promise<void> {
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.all(
    registrations
      .filter((registration) => {
        const url =
          registration.active?.scriptURL ??
          registration.waiting?.scriptURL ??
          registration.installing?.scriptURL ??
          "";
        return url.endsWith(SW_PATH);
      })
      .map((registration) => registration.unregister()),
  );
}

/** Keeps a copy of each app page so it opens without internet. */
async function cacheShellPages(): Promise<void> {
  const cache = await caches.open(PAGES_CACHE);
  const here = window.location.pathname;
  const pages = new Set(SHELL_PAGES);
  if (!PAGES_NOT_KEPT.some((page) => here.startsWith(page))) pages.add(here);
  await Promise.all(
    [...pages].map(async (page) => {
      if (await cache.match(page)) return;
      await cache.add(page).catch(() => {});
    }),
  );
}

let registration: ServiceWorkerRegistration | undefined;

/** A waiting worker counts as an update only when an older one already runs this page. */
function noteWaitingWorker(current: ServiceWorkerRegistration): void {
  if (current.waiting && navigator.serviceWorker.controller) setUpdateReady(true);
}

function watchForUpdate(current: ServiceWorkerRegistration): void {
  noteWaitingWorker(current);
  current.addEventListener("updatefound", () => {
    const worker = current.installing;
    if (!worker) return;
    worker.addEventListener("statechange", () => {
      if (worker.state === "installed") noteWaitingWorker(current);
    });
  });
}

let applying = false;

/**
 * Starts the waiting version and reloads once. Called only from the Parent Area button,
 * never from a child screen.
 */
export function applyUpdate(): void {
  const waiting = registration?.waiting;
  if (!waiting || applying) return;
  applying = true;
  navigator.serviceWorker.addEventListener(
    "controllerchange",
    () => window.location.reload(),
    { once: true },
  );
  waiting.postMessage({ type: "SKIP_WAITING" });
}

export async function registerServiceWorker(): Promise<void> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

  const hostname = window.location.hostname.toLowerCase();
  const switchedOff = new URLSearchParams(window.location.search).get("sw") === "off";
  const refused = !import.meta.env.PROD || inIframe() || isPreviewHost(hostname) || switchedOff;

  if (refused) {
    await unregisterAppWorkers().catch(() => {});
    return;
  }

  try {
    const current = await navigator.serviceWorker.register(SW_PATH);
    registration = current;
    watchForUpdate(current);
    // One look for a new version per app launch.
    if (navigator.onLine) void current.update().catch(() => {});
    await navigator.serviceWorker.ready;
    // Pages used to be kept under the worker's default name.
    void caches.delete(`workbox-runtime-${current.scope}`).catch(() => {});
    await cacheShellPages();
  } catch {
    // Offline support is an extra: the app still works online without it.
  }
}

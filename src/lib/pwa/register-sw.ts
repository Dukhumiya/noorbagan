/**
 * The only place the offline service worker is registered.
 * It never registers in development, inside an iframe or on a Lovable preview host,
 * and `?sw=off` switches it off on any host.
 */

const SW_PATH = "/sw.js";
const SHELL_PAGES = ["/", "/profiles", "/home", "/parent", "/meal"];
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
async function cacheShellPages(registration: ServiceWorkerRegistration): Promise<void> {
  const cache = await caches.open(`workbox-runtime-${registration.scope}`);
  const pages = new Set([...SHELL_PAGES, window.location.pathname]);
  await Promise.all(
    [...pages].map(async (page) => {
      if (await cache.match(page)) return;
      await cache.add(page).catch(() => {});
    }),
  );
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
    const registration = await navigator.serviceWorker.register(SW_PATH);
    await navigator.serviceWorker.ready;
    await cacheShellPages(registration);
  } catch {
    // Offline support is an extra: the app still works online without it.
  }
}

// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";

import { voicePacks } from "./scripts/vite-voice-packs";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  plugins: [
    // The list of each game's voice clips (/voice-packs.json), saved for offline play later.
    voicePacks(),
    // Offline support. The worker is generated here and registered only from
    // src/lib/pwa/register-sw.ts, which refuses dev, iframes and Lovable previews.
    // "prompt": a new version waits instead of taking over in the middle of a lesson.
    VitePWA({
      strategies: "generateSW",
      registerType: "prompt",
      injectRegister: null,
      filename: "sw.js",
      outDir: "dist/client",
      manifest: false,
      devOptions: { enabled: false },
      workbox: {
        skipWaiting: false,
        clientsClaim: false,
        globPatterns: [
          "**/*.{js,css,woff2,woff,png,svg,ico,webmanifest}",
          "offline.html",
          // Only the small core clips; each game's clips are a pack saved later.
          "audio/voice/common/**",
          "audio/voice/*.mp3",
        ],
        globIgnores: ["audio/voice/dev/**", "audio/voice/sample/**", "**/*.md"],
        navigateFallback: null,
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin && url.pathname.startsWith("/audio/voice/"),
            handler: "CacheFirst",
            // iPhone asks for audio in parts: answer them from the whole saved clip, and
            // never store a partial answer. Packs are removed by the parent, not by age.
            options: {
              cacheName: "nb-voice",
              rangeRequests: true,
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname === "/voice-packs.json",
            handler: "NetworkFirst",
            options: { cacheName: "nb-pages" },
          },
          {
            // Pages: fresh from the network when online, the saved copy when offline.
            // A weak signal gives up after four seconds; a page never saved shows offline.html.
            urlPattern: ({ request, url }) =>
              request.mode === "navigate" &&
              !url.pathname.startsWith("/~oauth") &&
              !url.pathname.startsWith("/dev/voice"),
            handler: "NetworkFirst",
            options: {
              cacheName: "nb-pages",
              networkTimeoutSeconds: 4,
              expiration: { maxEntries: 40 },
              cacheableResponse: { statuses: [200] },
              precacheFallback: { fallbackURL: "/offline.html" },
            },
          },
          {
            // Built files have a fingerprint in their name, so a saved copy never goes stale.
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/assets/"),
            handler: "CacheFirst",
            options: { cacheName: "nb-assets" },
          },
        ],
      },
    }),
  ],
});

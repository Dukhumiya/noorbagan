import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { HealthyChildBoundary } from "../components/HealthyChildBoundary";
import { FriendlyState } from "../components/FriendlyState";
import { Button } from "../components/ui/button";
import { Toaster } from "../components/ui/sonner";
import appCss from "../styles.css?url";
import { startSession } from "../lib/auth/session-store";
import { loadFamily, refreshFamily } from "../lib/family/family-store";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { isChunkLoadError } from "../lib/pwa/chunk-error";
import { requestProgressSync, startProgressSync } from "../lib/progress/progress-store";

function NotFoundComponent() {
  return (
    <main className="screen-enter motion-fade mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center bg-paper px-6">
      <FriendlyState
        title="এই পাতাটি নেই"
        note="পথ হারিয়ে গেছে। চলো বাগানে ফিরে যাই।"
        className="gap-4 [&>p:first-of-type]:text-heading"
      >
        <Button asChild size="child" className="mt-2 text-2xl">
          <Link to="/">বাগানে ফিরি</Link>
        </Button>
      </FriendlyState>
    </main>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  // A game file that could not be loaded (offline, or an older version): one calm way back.
  if (isChunkLoadError(error))
    return (
      <main className="screen-enter motion-fade mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center bg-paper px-6">
        <FriendlyState
          tone="sun"
          title="এই খেলাটি এখন খোলা যাচ্ছে না"
          note="ইন্টারনেট এলে আবার খুলবে, ইনশাআল্লাহ।"
          className="gap-4 [&>p:first-of-type]:text-heading"
        >
          <Button asChild size="child" className="mt-2 text-2xl">
            <a href="/">বাগানে ফিরি</a>
          </Button>
        </FriendlyState>
      </main>
    );

  return (
    <main className="screen-enter motion-fade mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center bg-paper px-6">
      <FriendlyState
        tone="sun"
        title="পাতাটি খোলা যায়নি"
        note="একটু সমস্যা হয়েছে। ভয় নেই, আবার চেষ্টা করি।"
        className="gap-4 [&>p:first-of-type]:text-heading"
      >
        <Button
          type="button"
          size="child"
          className="mt-2 text-2xl"
          onClick={() => {
            router.invalidate();
            reset();
          }}
        >
          আবার চেষ্টা করি
        </Button>
        <Button asChild variant="soft" size="child" className="text-xl">
          <a href="/">বাগানে ফিরি</a>
        </Button>
      </FriendlyState>
    </main>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "নূর বাগান" },
      { name: "description", content: "নূর বাগান: ছোটদের জন্য ছোট ছোট ইসলামি পাঠ।" },
      { name: "theme-color", content: "#f8f1df" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "নূর বাগান" },
      { property: "og:title", content: "নূর বাগান" },
      { property: "og:description", content: "নূর বাগান: ছোটদের জন্য ছোট ছোট ইসলামি পাঠ।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="bn">
      <head>
        <HeadContent />
      </head>
      <body>
        {/* The opening screen: plain HTML and CSS, so it shows before the app has loaded. */}
        <div className="splash" aria-hidden="true" data-testid="splash">
          <img
            src="/icon-192.png"
            alt=""
            width={120}
            height={120}
            className="rounded-[1.9rem] shadow-soft"
          />
          <p className="text-heading font-bold">নূর বাগান</p>
        </div>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  // Offline support: registered from one guarded place, and never in previews.
  useEffect(() => {
    void import("../lib/pwa/register-sw").then((module) => module.registerServiceWorker());
    void import("../lib/pwa/install").then((module) => module.listenForInstallOffer());
    // A re-recorded clip replaces the copy saved on the phone.
    void import("../lib/pwa/voice-packs").then((module) => module.refreshChanged());
  }, []);

  // The family and its progress live on the device; Supabase is contacted only when a
  // parent's session appears and, for progress, at most once per minute.
  useEffect(() => {
    void loadFamily();
    startSession(() => {
      void refreshFamily();
      requestProgressSync();
    });
    startProgressSync();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <HealthyChildBoundary><Outlet /></HealthyChildBoundary>
      {/* Short confirmations, used in the Parent Area only. */}
      <Toaster />
    </QueryClientProvider>
  );
}

import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";

import { PhoneScreen } from "@/components/PhoneScreen";
import { SceneHost } from "@/components/SceneHost";
import { audioManager } from "@/lib/audio/audio-manager";
import { hasSeenWelcome, markWelcomeSeen } from "@/lib/welcome";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  // The welcome screen shows the 3D characters, which only the browser can draw.
  ssr: false,
  beforeLoad: () => {
    if (hasSeenWelcome()) throw redirect({ to: "/profiles" });
  },
  head: () => ({
    meta: [
      { title: "নূর বাগান — স্বাগতম" },
      { name: "description", content: "নূর ও আমিনার সাথে নূর বাগানে ছোট ছোট ইসলামি পাঠ।" },
      { property: "og:title", content: "নূর বাগান — স্বাগতম" },
      { property: "og:description", content: "নূর ও আমিনার সাথে নূর বাগানে ছোট ছোট ইসলামি পাঠ।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Welcome,
});

function Welcome() {
  const navigate = useNavigate();

  const start = () => {
    audioManager.unlock();
    markWelcomeSeen();
    void navigate({ to: "/profiles" });
  };

  return (
    <PhoneScreen className="bg-sky">
      <div className="absolute inset-0">
        <SceneHost view="welcome" noorPose="wave" aminaPose="wave" />
      </div>

      <header className="pointer-events-none absolute inset-x-0 top-0 px-6 pt-[max(2.5rem,env(safe-area-inset-top))] text-center">
        <h1 className="text-5xl leading-tight font-bold text-foreground">নূর বাগান</h1>
        <p className="mt-2 text-xl font-semibold text-foreground/80">নূর ও আমিনার বাগানে এসো</p>
      </header>

      <div className="absolute inset-x-0 bottom-0 px-6 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={start}
          className="touch-target w-full rounded-full bg-primary px-8 py-5 text-3xl font-bold text-primary-foreground shadow-soft transition-transform active:scale-95"
        >
          শুরু করি
        </button>
      </div>
    </PhoneScreen>
  );
}

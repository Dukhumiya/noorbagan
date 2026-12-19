import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";

import { PhoneScreen } from "@/components/PhoneScreen";
import { SceneHost } from "@/components/SceneHost";
import { SkyBackdrop } from "@/components/SkyBackdrop";
import { Button } from "@/components/ui/button";
import { audioManager } from "@/lib/audio/audio-manager";
import { skyStyle, useSky } from "@/lib/use-sky";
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
  const sky = useSky();

  const start = () => {
    audioManager.unlock();
    markWelcomeSeen();
    void navigate({ to: "/profiles" });
  };

  return (
    <PhoneScreen className="bg-sky" style={skyStyle(sky)}>
      <SkyBackdrop sky={sky} />
      <div className="absolute inset-0">
        <SceneHost view="welcome" noorPose="wave" aminaPose="wave" sky={sky} />
      </div>

      <header className="pointer-events-none absolute inset-x-0 top-0 px-6 pt-[max(2.5rem,env(safe-area-inset-top))] text-center text-sky-ink">
        <h1 className="text-display font-bold">নূর বাগান</h1>
        <p className="mt-1 text-title font-bold">নূর ও আমিনার বাগানে এসো</p>
      </header>

      <div className="absolute inset-x-0 bottom-0 px-6 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <Button type="button" size="child" onClick={start} className="w-full py-5">
          শুরু করি
        </Button>
      </div>
    </PhoneScreen>
  );
}

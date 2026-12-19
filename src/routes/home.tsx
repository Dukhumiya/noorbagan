import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { Lock, Sprout } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ChildAvatar } from "@/components/ChildAvatar";
import { PhoneScreen } from "@/components/PhoneScreen";
import { SceneHost } from "@/components/SceneHost";
import { useTransientPose } from "@/game/use-transient-pose";
import { audioManager } from "@/lib/audio/audio-manager";
import { getActiveChildId } from "@/lib/family/active-child";
import { useFamily } from "@/lib/family/use-family";

export const Route = createFileRoute("/home")({
  // The garden is 3D, which only the browser can draw.
  ssr: false,
  // A child picks a profile before the garden opens.
  beforeLoad: () => {
    if (!getActiveChildId()) throw redirect({ to: "/profiles" });
  },
  head: () => ({
    meta: [
      { title: "নূর বাগান — বাগান" },
      { name: "description", content: "নূর বাগানের বাগান: আজকের পাঠ এখান থেকে শুরু হয়।" },
      { property: "og:title", content: "নূর বাগান — বাগান" },
      { property: "og:description", content: "নূর বাগানের বাগান: আজকের পাঠ এখান থেকে শুরু হয়।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChildHome,
});

const NOTE_MILLISECONDS = 2600;

function ChildHome() {
  const [noorPose, playNoor] = useTransientPose("idle");
  const [aminaPose, playAmina] = useTransientPose("idle");
  const [noteShown, setNoteShown] = useState(false);
  const noteTimer = useRef<number | undefined>(undefined);
  const { children } = useFamily();
  const activeChild = children.find((child) => child.id === getActiveChildId());

  useEffect(() => () => window.clearTimeout(noteTimer.current), []);

  const openTodaysLesson = () => {
    audioManager.unlock();
    // No lessons exist yet: the children cheer and a gentle note appears.
    playNoor("happy", NOTE_MILLISECONDS);
    playAmina("happy", NOTE_MILLISECONDS);
    setNoteShown(true);
    window.clearTimeout(noteTimer.current);
    noteTimer.current = window.setTimeout(() => setNoteShown(false), NOTE_MILLISECONDS);
  };

  return (
    <PhoneScreen className="bg-sky">
      <div
        className="absolute inset-0"
        data-testid="garden"
        data-noor-pose={noorPose}
        data-amina-pose={aminaPose}
      >
        <SceneHost
          view="home"
          noorPose={noorPose}
          aminaPose={aminaPose}
          onTapNoor={() => playNoor("wave")}
          onTapAmina={() => playAmina("wave")}
        />
      </div>

      <Link
        to="/profiles"
        aria-label={activeChild ? `${activeChild.nickname} — অন্য কেউ?` : "তুমি কে?"}
        className="touch-target absolute top-[max(1rem,env(safe-area-inset-top))] left-4 flex items-center gap-2 rounded-full bg-card/70 py-1 pr-4 pl-1"
      >
        <ChildAvatar color={activeChild?.color ?? "leaf"} className="size-14" />
        <span className="max-w-32 truncate text-xl font-bold">{activeChild?.nickname ?? ""}</span>
      </Link>

      <Link
        to="/parent"
        aria-label="অভিভাবক"
        className="touch-target absolute top-[max(1rem,env(safe-area-inset-top))] right-4 flex size-16 items-center justify-center rounded-full bg-card/60 text-muted-foreground"
      >
        <Lock className="size-6" aria-hidden="true" />
      </Link>

      <div className="absolute inset-x-0 bottom-0 px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={openTodaysLesson}
          className="touch-target flex w-full items-center gap-4 rounded-[2rem] bg-card p-4 text-left text-card-foreground shadow-soft transition-transform active:scale-[0.98]"
        >
          <span className="flex size-20 shrink-0 items-center justify-center rounded-3xl bg-accent text-accent-foreground">
            <Sprout className="size-10" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-3xl leading-tight font-bold">আজকের পাঠ</span>
            <span className="block min-h-7 text-xl text-muted-foreground" aria-live="polite">
              {noteShown ? "শীঘ্রই আসছে" : ""}
            </span>
          </span>
        </button>
      </div>
    </PhoneScreen>
  );
}

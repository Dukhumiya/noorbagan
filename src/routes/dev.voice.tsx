import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Volume2 } from "lucide-react";
import { useMemo, useState } from "react";

import { ParentGate } from "@/components/parent/ParentGate";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import common from "@/content/voice-common.json";
import healthy from "@/content/healthy-use.json";
import { allDuas } from "@/features/lessons/duas";
import { allLessons } from "@/features/lessons/lesson-library";
import { audioManager } from "@/lib/audio/audio-manager";
import { SPEAK_AS } from "@/lib/audio/pronunciation";
import { collectVoiceLines, pronunciationSampleId } from "@/lib/audio/voice-lines";
import { voiceSrc } from "@/lib/audio/voice-src";
import { ACTIVE_SET, voiceFor } from "@/lib/audio/voices";

/** For the owner only: listen to every clip and check how the Islamic phrases are said. */
export const Route = createFileRoute("/dev/voice")({
  // The gate question is random, so it is made in the browser only.
  ssr: false,
  head: () => ({
    meta: [
      { title: "নূর বাগান — কণ্ঠ যাচাই" },
      { name: "description", content: "নূর বাগানের কণ্ঠের ক্লিপ শোনা ও যাচাইয়ের পাতা।" },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "নূর বাগান — কণ্ঠ যাচাই" },
      { property: "og:description", content: "নূর বাগানের কণ্ঠের ক্লিপ শোনা ও যাচাইয়ের পাতা।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: VoiceCheckRoute,
});

function VoiceCheckRoute() {
  const [unlocked, setUnlocked] = useState(false);
  return unlocked ? <VoiceCheck /> : <ParentGate onUnlock={() => setUnlocked(true)} />;
}

function PlayButton({ id }: { id: string }) {
  return (
    <Button
      type="button"
      variant="soft"
      size="parent"
      aria-label={`${id} শুনি`}
      className="shrink-0 px-4"
      onClick={() => {
        audioManager.unlock();
        void audioManager.playVoice(voiceSrc(id));
      }}
    >
      <Volume2 aria-hidden="true" />
    </Button>
  );
}

function VoiceCheck() {
  const lines = useMemo(
    () => collectVoiceLines({ lessons: allLessons, duas: allDuas, healthy, common }),
    [],
  );
  const clips = lines.filter((line) => !line.id.startsWith("dev/"));
  const human = clips.filter((line) => line.kind === "human").length;
  return (
    <main className="mx-auto min-h-dvh w-full max-w-md bg-paper px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-10">
      <Button asChild variant="soft" size="round">
        <Link to="/parent" aria-label="ফিরে যাই">
          <ArrowLeft aria-hidden="true" />
        </Link>
      </Button>
      <h1 className="mt-4 text-title font-bold">কণ্ঠ যাচাই</h1>
      <p className="mt-1 text-lg text-muted-foreground">
        চালু সেট: {ACTIVE_SET}। ক্লিপ না থাকলে বোতামে কোনো শব্দ হয় না।
      </p>

      <h2 className="mt-6 text-2xl font-bold">উচ্চারণ</h2>
      <ul className="mt-2 flex flex-col gap-2" data-testid="pronunciation-list">
        {SPEAK_AS.map(([written, spoken], index) => (
          <li key={written}>
            <Card className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3">
              <span className="min-w-0">
                <span className="block text-xl font-bold">{written}</span>
                <span className="block text-lg text-muted-foreground">বলা হয়: {spoken}</span>
              </span>
              <PlayButton id={pronunciationSampleId(index)} />
            </Card>
          </li>
        ))}
      </ul>

      <h2 className="mt-6 text-2xl font-bold">সব ক্লিপ</h2>
      <p className="text-lg text-muted-foreground">
        মোট {clips.length}টি; এর মধ্যে {human}টি শুধু ক্বারী বা শিক্ষক রেকর্ড করবেন।
      </p>
      <ul className="mt-2 flex flex-col gap-2" data-testid="clip-list">
        {clips.map((line) => (
          <li key={line.id} data-kind={line.kind}>
            <Card className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3">
              <span className="min-w-0">
                <span className="block text-sm break-all text-muted-foreground">{line.id}</span>
                <span
                  className="block text-lg font-semibold"
                  {...(line.kind === "human" ? { lang: "ar", dir: "rtl" as const } : {})}
                >
                  {line.text}
                </span>
                <span className="block text-base text-muted-foreground">
                  {line.kind === "human"
                    ? `মানুষের রেকর্ডিং (${line.reader === "teacher" ? "আরবি শিক্ষক" : "ক্বারী"})`
                    : `${line.role} · ${voiceFor(line.role)}`}
                </span>
              </span>
              <PlayButton id={line.id} />
            </Card>
          </li>
        ))}
      </ul>
    </main>
  );
}

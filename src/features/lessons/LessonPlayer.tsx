import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useEffect, useState } from "react";

import { PhoneScreen } from "@/components/PhoneScreen";
import { audioManager } from "@/lib/audio/audio-manager";
import { recordProgress } from "@/lib/progress/progress-store";
import { cn } from "@/lib/utils";

import { voiceSrc } from "./lesson-library";
import type { Lesson, LessonStep } from "./lesson-schema";
import { needsAction } from "./step-rules";
import {
  ChooseStep,
  DuaStep,
  IntroStep,
  MissionStep,
  RewardStep,
  TapSequenceStep,
  WatchStep,
} from "./steps/steps";

/** The line spoken when a step (or a narration line of it) appears. */
function stepVoice(step: LessonStep, line: number): string | undefined {
  switch (step.type) {
    case "intro":
      return step.voice;
    case "watch":
      return step.narration[line]?.voice;
    case "tap_sequence":
    case "choose":
    case "mission":
      return step.voice;
    default:
      return undefined;
  }
}

const SCENE_STEPS: readonly LessonStep["type"][] = ["intro", "watch"];

/**
 * Plays one lesson, one step at a time. There is no timer: the child moves on with
 * "পরেরটি". The lesson ends on the "শেষ" curtain, which only leads back to the garden.
 */
export function LessonPlayer({ lesson, childId }: { lesson: Lesson; childId: string }) {
  const [index, setIndex] = useState(0);
  const [line, setLine] = useState(0);
  const [readyIndex, setReadyIndex] = useState(-1);
  const [saving, setSaving] = useState(false);
  const [finished, setFinished] = useState(false);

  const step = lesson.steps[index];
  const voice = step ? stepVoice(step, line) : undefined;

  useEffect(() => {
    if (voice !== undefined && !finished) void audioManager.playVoice(voiceSrc(voice));
    return () => audioManager.stopVoice();
  }, [voice, index, line, finished]);

  if (!step) return null;

  const ready = !needsAction(step) || readyIndex === index;
  const dim = step.type === "mission" && !finished;

  const next = async () => {
    audioManager.unlock();
    if (step.type === "watch" && line < step.narration.length - 1) {
      setLine(line + 1);
      return;
    }
    if (step.type === "reward") {
      setSaving(true);
      // Saved on the phone first; it is sent on later, when there is internet.
      await recordProgress({ childId, lessonId: lesson.id, stars: step.stars }).catch(() => {});
      setFinished(true);
      return;
    }
    setLine(0);
    setIndex(index + 1);
  };

  return (
    <PhoneScreen
      className={cn(
        "flex flex-col transition-colors",
        dim ? "bg-foreground duration-700" : SCENE_STEPS.includes(step.type) ? "bg-sky" : "bg-background",
      )}
    >
      <header className="relative z-10 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <Link
          to="/home"
          aria-label="বাগানে ফিরি"
          className={cn(
            "touch-target flex size-16 items-center justify-center rounded-full bg-card/70 text-muted-foreground",
            dim && "opacity-40",
          )}
        >
          <X className="size-7" aria-hidden="true" />
        </Link>
        <ol
          aria-label="পাঠের ধাপ"
          data-testid="progress-dots"
          className={cn("flex items-center justify-center gap-2", dim && "opacity-40")}
        >
          {lesson.steps.map((_, dot) => (
            <li
              key={dot}
              {...(dot === index ? { "aria-current": "step" as const } : {})}
              className={cn(
                "rounded-full transition-all",
                dot === index ? "size-5 bg-primary" : "size-3",
                dot < index && "bg-primary/60",
                dot > index && "bg-card ring-2 ring-border",
              )}
            />
          ))}
        </ol>
        <span className="size-16" aria-hidden="true" />
      </header>

      <div className="relative min-h-0 flex-1" data-testid="lesson-step" data-step-type={step.type}>
        {step.type === "intro" && <IntroStep step={step} />}
        {step.type === "watch" && <WatchStep step={step} line={line} />}
        {step.type === "tap_sequence" && (
          <TapSequenceStep key={index} step={step} onReady={() => setReadyIndex(index)} />
        )}
        {step.type === "choose" && <ChooseStep key={index} step={step} onReady={() => setReadyIndex(index)} />}
        {step.type === "dua" && <DuaStep key={index} step={step} onReady={() => setReadyIndex(index)} />}
        {step.type === "mission" && <MissionStep step={step} />}
        {step.type === "reward" && <RewardStep step={step} />}
      </div>

      <footer className="relative z-10 px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={() => void next()}
          disabled={!ready || saving}
          className="touch-target w-full rounded-full bg-primary px-6 py-4 text-3xl font-bold text-primary-foreground shadow-soft transition-transform active:scale-[0.98] disabled:opacity-40"
        >
          পরেরটি
        </button>
      </footer>

      {finished && (
        <div
          role="dialog"
          aria-labelledby="curtain-title"
          className="absolute inset-0 z-20 flex animate-in flex-col items-center justify-center gap-6 bg-primary px-6 text-center text-primary-foreground duration-700 slide-in-from-top"
        >
          <h1 id="curtain-title" className="text-7xl font-bold">
            শেষ
          </h1>
          <p className="text-3xl leading-snug font-semibold">
            আজকের পাঠ শেষ। আবার কাল দেখা হবে, ইনশাআল্লাহ।
          </p>
          <Link
            to="/home"
            className="touch-target mt-4 flex items-center justify-center rounded-full bg-card px-10 py-4 text-3xl font-bold text-card-foreground shadow-soft"
          >
            বাগানে ফিরি
          </Link>
        </div>
      )}
    </PhoneScreen>
  );
}

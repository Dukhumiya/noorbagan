import { endActivity, setMealRest } from "@/lib/healthy-use/coordinator";
import { Link, useNavigate } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { PhoneScreen } from "@/components/PhoneScreen";
import { Button } from "@/components/ui/button";
import { audioManager } from "@/lib/audio/audio-manager";
import { commonLine, lastFeedbackText, pickFeedback } from "@/lib/audio/feedback";
import { useFamily } from "@/lib/family/use-family";
import { recordProgress } from "@/lib/progress/progress-store";
import { cn } from "@/lib/utils";
import type { CharacterVariant } from "@/game/poses";

import { MASJID_PIECES, masjidPieceCount } from "@/game/garden-items";
import { useProgress } from "@/lib/progress/use-progress";

import { getDua } from "./duas";
import { gardenItemOfLesson, voiceSrc } from "./lesson-library";
import type { Lesson, LessonStep } from "./lesson-schema";
import { InteractiveSceneStep, RestStep, MealRewardStep } from "./steps/MealSteps";
import { CardOrderStep, MirrorStep, ReciteStep } from "./steps/SalahSteps";
import { WuduCharacterChoice, WuduSequenceStep } from "./steps/WuduSteps";
import { needsAction } from "./step-rules";
import {
  ChooseStep,
  DuaStep,
  GlyphCardStep,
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
    case "wudu_sequence":
    case "choose":
    case "mission":
    case "interactive_scene":
    case "mirror":
    case "card_order":
    case "glyph_card":
      return step.voice;
    case "recite": {
      const part = step.parts[line];
      return part?.dua ? getDua(part.dua)?.voice : part?.voice;
    }
    default:
      return undefined;
  }
}

const SCENE_STEPS: readonly LessonStep["type"][] = ["intro", "watch", "wudu_sequence", "recite"];

/**
 * Plays one lesson, one step at a time. There is no timer: the child moves on with
 * "পরেরটি". The lesson ends on the "শেষ" curtain: back to the garden, or to "সব খেলা". No next lesson starts by itself.
 */
export interface MealRuntime {
  initialIndex: number;
  stage: number;
  playDay: number;
  audioStarted: boolean;
  onStep: (index: number, audioStarted?: boolean) => Promise<void>;
  onComplete: () => Promise<void>;
}
export function LessonPlayer({
  lesson,
  childId,
  meal,
}: {
  lesson: Lesson;
  childId: string;
  meal?: MealRuntime;
}) {
  const [index, setIndex] = useState(meal?.initialIndex ?? 0);
  const navigate = useNavigate();
  const saveLock = useRef(false);
  const [saveError, setSaveError] = useState(false);
  const [line, setLine] = useState(0);
  const [readyIndex, setReadyIndex] = useState(-1);
  const [saving, setSaving] = useState(false);
  const [finished, setFinished] = useState(false);
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterVariant | undefined>(undefined);
  const [waterSaved, setWaterSaved] = useState(false);
  const { children } = useFamily();
  const childColor = children.find((child) => child.id === childId)?.color ?? "leaf";
  const choosing = lesson.character_choice === true && selectedCharacter === undefined;
  // The masjid as it stands once this lesson is finished: other lessons' pieces plus this one.
  const progress = useProgress();
  const others = (progress ?? []).filter(
    (row) => row.childId === childId && row.lessonId !== lesson.id,
  );
  const pieces = Math.min(
    MASJID_PIECES.length,
    masjidPieceCount(others, gardenItemOfLesson) +
      (gardenItemOfLesson(lesson.id) === "masjid_piece" ? 1 : 0),
  );

  const step = lesson.steps[index];
  // The reward screen says one reward line, chosen once when the step appears. A meal
  // gives a star on the plate, so it uses the line that does not promise a garden item.
  const isMeal = meal !== undefined;
  const rewardLine = useMemo(
    // It never opens with the phrase the last praise opened with.
    () =>
      isMeal
        ? commonLine("common/meal-reward")
        : pickFeedback("reward", Math.random, lastFeedbackText()),
    [index, isMeal],
  );
  const voice =
    !choosing && step
      ? step.type === "reward"
        ? rewardLine.id
        : stepVoice(step, line)
      : undefined;
  useEffect(() => {
    if (meal) setMealRest(step?.type === "rest");
    return () => { if (meal) setMealRest(false); };
  }, [meal !== undefined, step?.type]);

  // On Wi-Fi the game's clips are saved in the background, for playing without internet.
  useEffect(() => {
    void import("@/lib/pwa/voice-packs").then((module) => module.saveLessonPacksQuietly(lesson));
  }, [lesson]);

  useEffect(() => {
    if (voice !== undefined && !finished) void audioManager.playVoice(voiceSrc(voice));
    return () => audioManager.stopVoice();
  }, [voice, index, line, finished]);

  if (!step) return null;

  if (choosing) {
    return (
      <PhoneScreen className="bg-sky">
        <header className="relative z-10 px-4 pt-[max(1rem,env(safe-area-inset-top))]">
          <Button asChild variant="soft" size="round" className="bg-card/90 text-muted-foreground">
            <Link to="/home" aria-label="বাগানে ফিরি">
              <X aria-hidden="true" />
            </Link>
          </Button>
        </header>
        <WuduCharacterChoice
          color={childColor}
          onPick={setSelectedCharacter}
          {...(lesson.character_choice_bn ? { title: lesson.character_choice_bn } : {})}
        />
      </PhoneScreen>
    );
  }

  const ready = !needsAction(step) || readyIndex === index;
  const dim = step.type === "mission" && !finished;

  const advance = async () => {
    const nextIndex = index + 1;
    if (meal) await meal.onStep(nextIndex);
    setLine(0);
    setIndex(nextIndex);
  };
  const next = async () => {
    audioManager.unlock();
    const lines =
      step.type === "watch" ? step.narration.length : step.type === "recite" ? step.parts.length : 1;
    if (line < lines - 1) {
      setLine(line + 1);
      return;
    }
    if (step.type === "reward") {
      if (saveLock.current) return;
      saveLock.current = true;
      setSaving(true);
      setSaveError(false);
      try {
        if (meal) {
          await meal.onComplete();
          await endActivity();
          await navigate({ to: "/home" });
          return;
        }
        // Saved on the phone first; it is sent on later, when there is internet.
        await recordProgress({ childId, lessonId: lesson.id, stars: step.stars, waterSaved });
        setFinished(true);
        const block = await endActivity();
        if (block) await navigate({ to: "/home" });
      } catch {
        setSaveError(true);
      } finally {
        saveLock.current = false;
        setSaving(false);
      }
      return;
    }
    await advance();
  };

  return (
    <PhoneScreen
      className={cn(
        "flex flex-col transition-colors",
        dim
          ? "bg-foreground duration-700"
          : SCENE_STEPS.includes(step.type)
            ? "bg-sky"
            : "bg-paper",
      )}
    >
      {step.type !== "rest" && (
        <header className="relative z-10 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))]">
          <Button
            asChild
            variant="soft"
            size="round"
            className={cn("bg-card/90 text-muted-foreground", dim && "opacity-40")}
          >
            <Link to="/home" aria-label="বাগানে ফিরি">
              <X aria-hidden="true" />
            </Link>
          </Button>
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
                  // The dot for this step grows into a short bar; finished dots fill in.
                  "h-3 rounded-full transition-[width,background-color,box-shadow] duration-700 ease-spring",
                  dot === index ? "w-8 bg-primary" : "w-3",
                  dot < index && "bg-primary/70",
                  dot > index && "bg-card ring-2 ring-border",
                )}
              />
            ))}
          </ol>
          <span className="size-16" aria-hidden="true" />
        </header>
      )}

      <div
        key={index}
        className="step-enter motion-fade relative min-h-0 flex-1"
        data-testid="lesson-step"
        data-step-type={step.type}
      >
        {step.type === "intro" && <IntroStep step={step} />}
        {step.type === "watch" && (
          <WatchStep
            step={step}
            line={line}
            {...(selectedCharacter ? { character: selectedCharacter } : {})}
            color={childColor}
            pieces={pieces}
          />
        )}
        {step.type === "mirror" && (
          <MirrorStep step={step} character={selectedCharacter ?? "noor"} color={childColor} />
        )}
        {step.type === "card_order" && (
          <CardOrderStep
            key={index}
            step={step}
            character={selectedCharacter ?? "noor"}
            color={childColor}
            onReady={() => setReadyIndex(index)}
          />
        )}
        {step.type === "recite" && (
          <ReciteStep
            step={step}
            line={line}
            character={selectedCharacter ?? "noor"}
            color={childColor}
          />
        )}
        {step.type === "wudu_sequence" && (
          <WuduSequenceStep
            key={index}
            step={step}
            character={selectedCharacter ?? "noor"}
            color={childColor}
            onReady={() => setReadyIndex(index)}
            onWaterSaved={setWaterSaved}
          />
        )}
        {step.type === "tap_sequence" && (
          <TapSequenceStep key={index} step={step} onReady={() => setReadyIndex(index)} />
        )}
        {step.type === "choose" && (
          <ChooseStep key={index} step={step} onReady={() => setReadyIndex(index)} />
        )}
        {step.type === "dua" && (
          <DuaStep key={index} step={step} onReady={() => setReadyIndex(index)} />
        )}
        {step.type === "glyph_card" && <GlyphCardStep step={step} />}
        {step.type === "mission" && <MissionStep step={step} />}
        {step.type === "interactive_scene" && (
          <InteractiveSceneStep
            key={index}
            step={step}
            playDay={meal?.playDay ?? 1}
            onReady={() => setReadyIndex(index)}
          />
        )}
        {step.type === "rest" && meal && (
          <RestStep
            step={step}
            stage={meal.stage}
            audioStarted={meal.audioStarted}
            onAudioStarted={() => meal.onStep(index, true)}
            onEnd={() => void advance().catch(() => setSaveError(true))}
          />
        )}
        {step.type === "reward" &&
          (meal ? (
            <MealRewardStep text={lesson.meal_content?.reward_bn ?? ""} say={rewardLine.text} />
          ) : (
            <RewardStep step={step} pieces={pieces} say={rewardLine.text} />
          ))}
      </div>

      {step.type !== "rest" && (
        <footer className="relative z-10 px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <Button
            type="button"
            size="child"
            onClick={() => void next().catch(() => setSaveError(true))}
            disabled={!ready || saving}
            className="w-full px-6 disabled:opacity-40"
          >
            {meal && step.type === "reward" ? lesson.meal_content?.back_bn : "পরেরটি"}
          </Button>
          {saveError && (
            <p role="alert" className="mt-2 text-center text-lg">
              আবার চেষ্টা করি
            </p>
          )}
        </footer>
      )}

      {finished && (
        <div
          role="dialog"
          aria-labelledby="curtain-title"
          className="absolute inset-0 z-20 flex animate-in flex-col items-center justify-center gap-6 bg-primary px-6 text-center text-primary-foreground duration-700 ease-calm fade-in slide-in-from-top"
        >
          <h1 id="curtain-title" className="text-7xl font-bold">
            শেষ
          </h1>
          <p className="text-3xl leading-snug font-semibold">
            মাশাআল্লাহ! পাঠটি শেষ হয়েছে।
          </p>
          <Button
            asChild
            variant="soft"
            size="child"
            className="mt-4 bg-card px-10 text-card-foreground shadow-float hover:bg-card"
          >
            <Link to="/home">বাগানে ফিরি</Link>
          </Button>
          {!meal && (
            <Button
              asChild
              variant="quiet"
              size="child"
              className="px-8 text-2xl text-primary-foreground hover:bg-primary-foreground/15"
            >
              <Link to="/home" search={{ games: true }}>
                সব খেলা
              </Link>
            </Button>
          )}
        </div>
      )}
    </PhoneScreen>
  );
}

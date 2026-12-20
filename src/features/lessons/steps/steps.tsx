import { Check, Star, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { SceneHost } from "@/components/SceneHost";
import { GardenItemShape } from "@/game/flat/GardenItems2D";
import { rewardName } from "@/game/garden-items";
import type { SalahPoseId } from "@/game/salah-poses";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { audioManager } from "@/lib/audio/audio-manager";
import { toBanglaDigits } from "@/lib/bangla";
import { tapCorrect } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import type { ChildColor } from "@/lib/family/child-rules";
import type { CharacterVariant } from "@/game/poses";

import { voiceSrc } from "../lesson-library";
import type { StepOf } from "../lesson-schema";
import { LessonSceneHost } from "../LessonSceneHost";
import { getPicture } from "../pictures";
import { displayOrder, DUA_REPEATS, isNextInSequence } from "../step-rules";
import { RetryNote, Subtitle } from "./Subtitle";
import { useAnswerFeedback } from "./use-answer-feedback";

export function IntroStep({ step }: { step: StepOf<"intro"> }) {
  return (
    <div className="absolute inset-0">
      <SceneHost
        view="welcome"
        noorPose={step.character === "noor" ? step.pose : "idle"}
        aminaPose={step.character === "amina" ? step.pose : "idle"}
      />
      <Subtitle text={step.subtitle_bn} />
    </div>
  );
}

export function WatchStep({
  step,
  line,
  character,
  color,
  pieces,
}: {
  step: StepOf<"watch">;
  line: number;
  character?: CharacterVariant;
  color?: ChildColor;
  pieces?: number;
}) {
  const posture: SalahPoseId | undefined = step.posture;
  return (
    <div className="absolute inset-0">
      <LessonSceneHost
        name={step.scene}
        line={line}
        {...(character ? { character } : {})}
        {...(color ? { color } : {})}
        {...(posture ? { posture } : {})}
        {...(pieces !== undefined ? { pieces } : {})}
      />
      <Subtitle text={step.narration[line]?.subtitle_bn ?? ""} />
    </div>
  );
}

const optionClass =
  "press touch-target flex w-full items-center gap-4 rounded-3xl border-4 bg-card p-4 text-left text-2xl font-bold text-card-foreground shadow-soft focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden";

/** A label written only in Arabic script (a letter, word or number) is drawn as Arabic. */
const ARABIC_ONLY = /^[\u0600-\u06FF\s]+$/;

export function TapSequenceStep({
  step,
  onReady,
}: {
  step: StepOf<"tap_sequence">;
  onReady: () => void;
}) {
  const [done, setDone] = useState(0);
  const [hint, setHint] = useState(false);
  const shown = displayOrder(step.items);
  const feedback = useAnswerFeedback();

  const tap = (id: string, voice: string) => {
    audioManager.unlock();
    if (!isNextInSequence(step.items, done, id)) {
      setHint(true);
      feedback.wrong();
      return;
    }
    setHint(false);
    feedback.clear();
    tapCorrect();
    const named = audioManager.playVoice(voiceSrc(voice));
    setDone(done + 1);
    if (done + 1 === step.items.length) {
      feedback.right(named);
      onReady();
    }
  };

  return (
    // Five rows are taller than a small phone: the list scrolls instead of sliding under the header.
    <div className="h-full overflow-y-auto px-5">
      <div className="flex min-h-full flex-col justify-center gap-4 py-2">
        <h1 className="text-center text-heading font-bold">{step.prompt_bn}</h1>
        <ul className="flex flex-col gap-3">
          {shown.map((item) => {
            const place = step.items.findIndex((entry) => entry.id === item.id);
            const tapped = place < done;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={tapped}
                  onClick={() => tap(item.id, item.voice)}
                  className={cn(
                    optionClass,
                    tapped ? "border-primary bg-accent" : "border-transparent",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-12 shrink-0 items-center justify-center rounded-full text-2xl transition-colors duration-300",
                      tapped ? "bg-primary text-primary-foreground" : "bg-secondary",
                    )}
                    aria-hidden="true"
                  >
                    {tapped ? toBanglaDigits(place + 1) : ""}
                  </span>
                  {ARABIC_ONLY.test(item.label_bn) ? (
                    <span lang="ar" dir="rtl" className="min-w-0 text-4xl leading-none">
                      {item.label_bn}
                    </span>
                  ) : (
                    <span className="min-w-0">{item.label_bn}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        <RetryNote
          hint={hint ? step.hint_bn : null}
          say={feedback.retry}
          praise={feedback.praise}
        />
      </div>
    </div>
  );
}

export function ChooseStep({ step, onReady }: { step: StepOf<"choose">; onReady: () => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const solved = picked === step.answer;
  const feedback = useAnswerFeedback();

  const pick = (id: string) => {
    audioManager.unlock();
    setPicked(id);
    if (id === step.answer) {
      tapCorrect();
      feedback.right();
      onReady();
    } else feedback.wrong();
  };

  return (
    <div className="flex h-full flex-col justify-center gap-4 px-5">
      {step.prompt_glyph !== undefined && (
        <p
          lang="ar"
          dir="rtl"
          data-testid="prompt-glyph"
          className="text-center text-7xl leading-[1.6] font-bold"
        >
          {step.prompt_glyph}
        </p>
      )}
      <h1 className="text-center text-heading font-bold">{step.prompt_bn}</h1>
      <ul className="flex flex-col gap-3">
        {step.options.map((option) => {
          const Picture = getPicture(option.picture);
          const right = solved && option.id === step.answer;
          // A glyph option shows only the Arabic: the label would give the answer away.
          if (option.glyph !== undefined)
            return (
              <li key={option.id}>
                <button
                  type="button"
                  disabled={solved}
                  aria-pressed={right}
                  aria-label={option.label_bn}
                  onClick={() => pick(option.id)}
                  className={cn(
                    optionClass,
                    "justify-center",
                    right ? "border-primary bg-accent" : "border-transparent",
                  )}
                >
                  <span lang="ar" dir="rtl" className="text-5xl leading-[1.6]" aria-hidden="true">
                    {option.glyph}
                  </span>
                  {right && <Check className="size-9 shrink-0" aria-hidden="true" />}
                </button>
              </li>
            );
          return (
            <li key={option.id}>
              <button
                type="button"
                disabled={solved}
                aria-pressed={right}
                onClick={() => pick(option.id)}
                className={cn(
                  optionClass,
                  right ? "border-primary bg-accent" : "border-transparent",
                )}
              >
                <span
                  className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground"
                  aria-hidden="true"
                >
                  {right ? (
                    <Check className="size-9" />
                  ) : Picture ? (
                    <Picture className="size-9" />
                  ) : null}
                </span>
                <span className="min-w-0">{option.label_bn}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <RetryNote
        hint={picked !== null && !solved ? step.hint_bn : null}
        say={feedback.retry}
        praise={feedback.praise}
      />
    </div>
  );
}

export function DuaStep({ step, onReady }: { step: StepOf<"dua">; onReady: () => void }) {
  const [playing, setPlaying] = useState(false);
  const [reminder, setReminder] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const sayTogether = async () => {
    if (playing) return;
    audioManager.unlock();
    setPlaying(true);
    for (let round = 0; round < DUA_REPEATS; round += 1) {
      if (!alive.current) return;
      const result = await audioManager.playVoice(
        voiceSrc(reminder && step.reminder ? step.reminder.voice : step.voice),
      );
      // A missing recording is not waited for: the words stay on screen and the child goes on.
      if (result !== "played") break;
    }
    if (!alive.current) return;
    setPlaying(false);
    onReady();
  };

  const content = reminder && step.reminder ? step.reminder : step;
  return (
    <div className="flex h-full flex-col justify-center gap-5 overflow-y-auto px-5 py-4 text-center">
      <Card className="rounded-[2rem] p-6">
        <p
          lang="ar"
          dir="rtl"
          className={
            step.age_bands || step.reminder
              ? "text-3xl leading-[1.8] font-bold"
              : "text-5xl leading-[1.8] font-bold"
          }
        >
          {content.arabic}
        </p>
        <p className="mt-3 text-3xl font-bold">{content.pronunciation_bn}</p>
        <p className="mt-2 text-xl text-muted-foreground">{content.meaning_bn}</p>
      </Card>
      {step.reminder && (
        <Button
          type="button"
          variant="soft"
          size="child"
          disabled={playing}
          onClick={() => setReminder(!reminder)}
          aria-pressed={reminder}
          className="h-auto px-5 py-3 text-xl whitespace-normal aria-pressed:bg-accent aria-pressed:text-accent-foreground"
        >
          {step.reminder.label_bn}
        </Button>
      )}
      <Button
        type="button"
        variant="soft"
        size="child"
        onClick={() => void sayTogether()}
        disabled={playing}
        className="mx-auto gap-3 bg-accent text-2xl text-accent-foreground shadow-soft hover:bg-accent disabled:opacity-60"
      >
        <Volume2 aria-hidden="true" />
        একসাথে বলি
      </Button>
    </div>
  );
}

/** One Arabic letter, mark, word or number, large. The child listens, then moves on. */
export function GlyphCardStep({ step }: { step: StepOf<"glyph_card"> }) {
  return (
    <div className="flex h-full flex-col justify-center gap-5 overflow-y-auto px-5 py-4 text-center">
      <Card className="rounded-[2rem] p-6">
        <p lang="ar" dir="rtl" className="text-7xl leading-[1.8] font-bold" data-testid="glyph">
          {step.arabic}
        </p>
        <p className="mt-3 text-3xl font-bold">{step.pronunciation_bn}</p>
        <p className="mt-2 text-xl text-muted-foreground">{step.meaning_bn}</p>
        {step.note_bn !== undefined && <p className="mt-3 text-xl">{step.note_bn}</p>}
      </Card>
      <Button
        type="button"
        variant="soft"
        size="child"
        onClick={() => {
          audioManager.unlock();
          void audioManager.playVoice(voiceSrc(step.voice));
        }}
        className="mx-auto gap-3 bg-accent text-2xl text-accent-foreground shadow-soft hover:bg-accent"
      >
        <Volume2 aria-hidden="true" />
        আবার শুনি
      </Button>
      {step.source_bn !== undefined && (
        <p className="text-sm text-muted-foreground" data-testid="glyph-source">
          {step.source_bn}
        </p>
      )}
    </div>
  );
}

/** A real-world task. The screen goes dim and calm so the phone is easy to put down. */
export function MissionStep({ step }: { step: StepOf<"mission"> }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 px-6 text-center">
      <p className="text-4xl leading-snug font-bold text-background">{step.task_bn}</p>
      <p className="text-xl text-background/70">পরে আব্বু বা আম্মু দেখে নেবেন।</p>
    </div>
  );
}

export function RewardStep({
  step,
  pieces = 0,
  say,
}: {
  step: StepOf<"reward">;
  pieces?: number;
  /** The line the voice speaks as the reward appears. */
  say: string;
}) {
  const name = rewardName(step.garden_item, pieces);
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 px-6 text-center">
      <p
        className="flex gap-2 text-star"
        role="img"
        aria-label={`${toBanglaDigits(step.stars)}টি তারা`}
        data-testid="reward-stars"
        data-stars={step.stars}
      >
        {Array.from({ length: step.stars }, (_, index) => (
          <Star
            key={index}
            className="star-settle size-20 fill-current stroke-star-edge"
            style={{ animationDelay: `${0.15 + index * 0.28}s` }}
            aria-hidden="true"
          />
        ))}
      </p>
      <h1 className="text-heading leading-snug font-bold" data-testid="reward-line">
        {say}
      </h1>
      <svg
        viewBox="-50 -95 100 105"
        className="h-40 w-40 rounded-[2rem] bg-accent shadow-soft"
        role="img"
        aria-label={name}
      >
        <GardenItemShape item={step.garden_item} pieces={Math.max(1, pieces)} />
      </svg>
      <p className="text-2xl font-semibold">তোমার বাগানে এলো: {name}</p>
    </div>
  );
}

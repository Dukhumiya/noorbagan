import { useEffect, useRef, useState } from "react";
import type { StepOf } from "../lesson-schema";
import { LessonSceneHost } from "../LessonSceneHost";
import { voiceSrc } from "../lesson-library";
import { Button } from "@/components/ui/button";
import { audioManager } from "@/lib/audio/audio-manager";
import { tapCorrect } from "@/lib/haptics";
import { heldLongEnough, restVoice, rightHand, washTap } from "@/lib/progress/meal-rules";
import { HandDrawing, PlateDrawing } from "../scenes/MealSceneFlat";
import { RetryNote } from "./Subtitle";
import { useAnswerFeedback } from "./use-answer-feedback";
import { toBanglaDigits } from "@/lib/bangla";

export function InteractiveSceneStep({
  step,
  playDay,
  onReady,
}: {
  step: StepOf<"interactive_scene">;
  playDay: number;
  onReady: () => void;
}) {
  const [count, setCount] = useState(0);
  const [solved, setSolved] = useState(false);
  const [retry, setRetry] = useState(false);
  const countRef = useRef(0);
  const feedback = useAnswerFeedback();
  function tap(id: string) {
    audioManager.unlock();
    if (step.interaction === "wash") {
      if (countRef.current >= 3) return;
      const next = washTap(countRef.current);
      countRef.current = next;
      tapCorrect();
      setCount(next);
      const voice = step.items[next - 1]?.voice;
      const named = voice ? audioManager.playVoice(voiceSrc(voice)) : undefined;
      if (next === 3) {
        setSolved(true);
        feedback.right(named);
        onReady();
      }
    } else if (!solved) {
      const right = rightHand(id);
      setRetry(!right);
      if (right) {
        tapCorrect();
        setSolved(true);
        onReady();
        // From the fourth day the extra line is said here; otherwise one praise line.
        if (playDay >= 4 && step.day_four_voice) {
          feedback.clear();
          void audioManager.playVoice(voiceSrc(step.day_four_voice));
        } else feedback.right();
      } else feedback.wrong();
    }
  }
  return (
    <div className="flex h-full flex-col gap-3 px-5 py-4">
      <h1 className="text-center text-heading font-bold">{step.prompt_bn}</h1>
      {step.day_four_bn && playDay >= 4 && (
        <p className="text-center text-2xl font-semibold">{step.day_four_bn}</p>
      )}
      <div className="min-h-0 flex-1">
        <LessonSceneHost name={step.scene} line={0} count={count} solved={solved} />
      </div>
      {step.interaction === "wash" ? (
        <Button
          type="button"
          variant="soft"
          size="child"
          disabled={solved}
          onClick={() => tap("drop")}
          className="mx-auto min-h-24 min-w-32 flex-col gap-0 py-2 text-2xl disabled:opacity-60"
        >
          <svg viewBox="0 0 50 60" className="size-12" aria-hidden="true">
            <path d="M25 2 Q3 30 8 43 Q25 66 42 43 Q47 30 25 2" fill="currentColor" />
          </svg>
          {step.items[0]?.label_bn}
          <span aria-live="polite">{toBanglaDigits(count)} / ৩</span>
        </Button>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {step.items.map((item) => (
            <button
              type="button"
              key={item.id}
              disabled={solved}
              aria-pressed={solved && item.id === "right"}
              onClick={() => tap(item.id)}
              className="press touch-target flex flex-col items-center rounded-3xl border-4 border-transparent bg-card p-3 text-2xl font-bold shadow-soft focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden aria-pressed:border-primary aria-pressed:bg-accent"
            >
              <HandDrawing right={item.id === "right"} />
              {item.label_bn}
            </button>
          ))}
        </div>
      )}
      <RetryNote hint={retry ? step.hint_bn : null} say={feedback.retry} praise={feedback.praise} />
    </div>
  );
}
export function RestStep({
  step,
  stage,
  audioStarted,
  onAudioStarted,
  onEnd,
}: {
  step: StepOf<"rest">;
  stage: number;
  audioStarted: boolean;
  onAudioStarted: () => Promise<void>;
  onEnd: () => void;
}) {
  const alive = useRef(false);
  const started = useRef(audioStarted);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const heldAt = useRef<number | undefined>(undefined);
  const [holding, setHolding] = useState(false);
  const end = useRef(onEnd);
  end.current = onEnd;
  const mark = useRef(onAudioStarted);
  mark.current = onAudioStarted;
  useEffect(() => {
    alive.current = true;
    audioManager.stopAll();
    if (!started.current) {
      started.current = true;
      void mark.current().then(() => {
        const voice = restVoice(stage, step.story_voice, step.opening_voice);
        if (alive.current && voice) void audioManager.playVoice(voiceSrc(voice));
      });
    }
    return () => {
      alive.current = false;
      audioManager.stopAll();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [stage, step.story_voice, step.opening_voice]);
  function cancel() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = undefined;
    heldAt.current = undefined;
    setHolding(false);
  }
  function begin() {
    if (heldAt.current !== undefined) return;
    heldAt.current = performance.now();
    setHolding(true);
    timer.current = setTimeout(() => {
      if (heldAt.current !== undefined && heldLongEnough(heldAt.current, performance.now())) {
        cancel();
        end.current();
      }
    }, 2000);
  }
  return (
    <div
      className="meal-rest-enter absolute inset-0 z-30 flex flex-col items-center justify-center bg-meal-night text-background"
      data-testid="meal-rest"
      data-stage={stage}
    >
      <div
        className={
          stage === 3
            ? "meal-darken pointer-events-none flex flex-col items-center gap-6 px-6"
            : "pointer-events-none flex flex-col items-center gap-6 px-6 opacity-15"
        }
      >
        <h1 className="text-center text-3xl font-semibold">{step.prompt_bn}</h1>
        <svg viewBox="0 0 360 360" className="w-64" aria-hidden="true">
          <path d="M260 25 Q215 80 281 88 Q218 108 211 61 Q213 36 260 25" fill="currentColor" />
          <PlateDrawing />
        </svg>
      </div>
      <button
        type="button"
        className="touch-target absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] flex max-w-[calc(100%-2rem)] touch-none items-center gap-2 rounded-full border border-background/25 bg-background/10 px-4 py-2 text-base font-medium text-background/90 select-none focus-visible:ring-2 focus-visible:ring-background/60 focus-visible:outline-hidden"
        data-holding={holding}
        onPointerDown={(e) => {
          if (e.isPrimary === false || e.button > 0) return;
          e.preventDefault();
          begin();
        }}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onPointerLeave={cancel}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            if (!e.repeat) begin();
          }
        }}
        onKeyUp={cancel}
        onBlur={cancel}
        onContextMenu={(e) => e.preventDefault()}
      >
        <span>{step.parent_label_bn}</span>
        {holding && (
          <svg viewBox="0 0 24 24" className="size-6 shrink-0 -rotate-90" aria-hidden="true">
            <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.25" />
            <circle
              cx="12"
              cy="12"
              r="10"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              pathLength="1"
              strokeDasharray="1"
              strokeDashoffset="1"
              className="meal-parent-hold-ring"
            />
          </svg>
        )}
      </button>
    </div>
  );
}
export function MealRewardStep({ text, say }: { text: string; say: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 px-6 text-center">
      <svg viewBox="0 0 360 360" className="w-72" role="img" aria-label="প্লেটে একটি তারা">
        <PlateDrawing glow />
        <path
          d="M180 193 L190 221 L220 221 L196 239 L205 267 L180 250 L155 267 L164 239 L140 221 L170 221 Z"
          className="star-settle fill-star stroke-star-edge"
          strokeWidth="3"
          strokeLinejoin="round"
          style={{ animationDelay: "0.2s" }}
        />
      </svg>
      <h1 className="text-heading font-bold">{text}</h1>
      <p className="text-2xl font-semibold" data-testid="reward-line">
        {say}
      </p>
    </div>
  );
}

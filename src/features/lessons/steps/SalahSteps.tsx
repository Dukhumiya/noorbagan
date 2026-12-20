import { Volume2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { CharacterVariant } from "@/game/poses";
import { audioManager } from "@/lib/audio/audio-manager";
import { toBanglaDigits } from "@/lib/bangla";
import { childColorVar, type ChildColor } from "@/lib/family/child-rules";
import { tapCorrect } from "@/lib/haptics";
import { cn } from "@/lib/utils";

import { getDua } from "../duas";
import { voiceSrc } from "../lesson-library";
import type { StepOf } from "../lesson-schema";
import { LessonSceneHost } from "../LessonSceneHost";
import { genderNote, getPosture } from "../salah-content";
import { SalahFigure2D } from "../scenes/SalahPoseFlat";
import { displayOrder, isNextInSequence } from "../step-rules";
import { RetryNote } from "./Subtitle";
import { useAnswerFeedback } from "./use-answer-feedback";

interface FigureProps {
  character: CharacterVariant;
  color: ChildColor;
}

/** Mirror mode: one large still posture card for the child to copy. No camera is used. */
export function MirrorStep({ step, character, color }: { step: StepOf<"mirror"> } & FigureProps) {
  const note = genderNote(step.posture, character);
  return (
    <div
      className="flex h-full flex-col items-center justify-center gap-4 px-5 text-center"
      data-testid="mirror-step"
    >
      <h1 className="text-heading font-bold">{step.title_bn}</h1>
      <Card className="w-full max-w-sm rounded-[2rem] p-4">
        <svg
          viewBox="-75 -145 165 165"
          className="mx-auto h-64 w-full"
          role="img"
          aria-label={getPosture(step.posture)?.name_bn ?? step.title_bn}
          data-testid="posture-card"
        >
          <rect x="-66" y="-2" width="150" height="10" rx="5" className="fill-accent" />
          <SalahFigure2D
            posture={step.posture}
            variant={character}
            cloth={childColorVar(color)}
            turn={step.posture === "salam" ? "both" : "none"}
          />
        </svg>
        <p className="text-3xl font-bold">{getPosture(step.posture)?.name_bn}</p>
      </Card>
      <p className="text-2xl font-semibold">{step.note_bn}</p>
      {note && (
        <p className="text-xl text-muted-foreground" data-testid="gender-note">
          {note}
        </p>
      )}
    </div>
  );
}

/** Posture cards, shown mixed up; the child taps them in the order of the prayer. */
export function CardOrderStep({
  step,
  character,
  color,
  onReady,
}: { step: StepOf<"card_order">; onReady: () => void } & FigureProps) {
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
    <div className="flex h-full flex-col justify-center gap-3 overflow-y-auto px-4 py-2" data-testid="card-order">
      <h1 className="text-center text-2xl font-bold">{step.prompt_bn}</h1>
      <ul className="grid grid-cols-3 gap-2">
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
                  "press touch-target relative flex w-full flex-col items-center rounded-3xl border-4 bg-card p-1 text-center text-lg leading-tight font-bold text-card-foreground shadow-soft focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden",
                  tapped ? "border-primary bg-accent" : "border-transparent",
                )}
              >
                <svg viewBox="-75 -145 165 160" className="h-20 w-full" aria-hidden="true">
                  <SalahFigure2D
                    posture={item.posture}
                    variant={character}
                    cloth={childColorVar(color)}
                    turn={item.posture === "salam" ? "both" : "none"}
                  />
                </svg>
                <span className="min-h-12 px-1">{item.label_bn}</span>
                {tapped && (
                  <span
                    className="absolute top-1 left-1 flex size-8 items-center justify-center rounded-full bg-primary text-lg text-primary-foreground"
                    aria-hidden="true"
                  >
                    {toBanglaDigits(place + 1)}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <RetryNote hint={hint ? step.hint_bn : null} say={feedback.retry} praise={feedback.praise} />
    </div>
  );
}

/** One part of the prayer: the posture above, the words said in it below. */
export function ReciteStep({
  step,
  line,
  character,
  color,
}: { step: StepOf<"recite">; line: number } & FigureProps) {
  const part = step.parts[line] ?? step.parts[0];
  if (!part) return null;
  const dua = getDua(part.dua);
  return (
    <div className="flex h-full flex-col" data-testid="recite-step" data-part={line}>
      <div className="relative h-[36%] shrink-0">
        <LessonSceneHost
          name={step.scene}
          line={part.turn === "left" ? 1 : 0}
          posture={part.posture}
          character={character}
          color={color}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto rounded-t-[2rem] bg-paper px-4 pt-3 pb-2 text-center">
        <p className="text-xl font-semibold text-muted-foreground">
          {step.title_bn} · {toBanglaDigits(line + 1)}/{toBanglaDigits(step.parts.length)}
        </p>
        <h1 className="mt-1 text-3xl leading-snug font-bold">{part.label_bn}</h1>
        {dua && (
          <Card className="mt-3 rounded-[2rem] p-4" data-testid="recite-dua" data-dua={dua.id}>
            <h2 className="text-xl font-bold text-muted-foreground">{dua.title_bn}</h2>
            <ul className="mt-2 flex flex-col gap-4">
              {dua.lines.map((entry) => (
                <li key={entry.arabic}>
                  <p lang="ar" dir="rtl" className="text-3xl leading-[1.9] font-bold">
                    {entry.arabic}
                  </p>
                  <p className="mt-1 text-2xl font-bold">{entry.pronunciation_bn}</p>
                  <p className="mt-1 text-xl text-muted-foreground">{entry.meaning_bn}</p>
                </li>
              ))}
            </ul>
            <Button
              type="button"
              variant="soft"
              size="child"
              onClick={() => {
                audioManager.unlock();
                void audioManager.playVoice(voiceSrc(dua.voice));
              }}
              className="mx-auto mt-4 gap-3 bg-accent text-2xl text-accent-foreground hover:bg-accent"
            >
              <Volume2 aria-hidden="true" />
              আবার শুনি
            </Button>
          </Card>
        )}
      </div>
    </div>
  );
}

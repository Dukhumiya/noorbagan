import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { audioManager } from "@/lib/audio/audio-manager";
import { childColorVar, type ChildColor } from "@/lib/family/child-rules";
import { tapCorrect } from "@/lib/haptics";
import { toBanglaDigits } from "@/lib/bangla";
import type { CharacterVariant } from "@/game/poses";

import { LessonSceneHost } from "../LessonSceneHost";
import { voiceSrc } from "../lesson-library";
import type { StepOf } from "../lesson-schema";
import {
  applyWuduTap,
  highlightedPart,
  initialWuduState,
  showsPartName,
  waterCapacity,
  waterSaved,
  type WuduPart,
} from "../wudu-rules";
import { WuduChildFigure } from "../scenes/WuduGhatFlat";
import { RetryNote } from "./Subtitle";
import { useAnswerFeedback } from "./use-answer-feedback";

/** A fresh choice for this lesson only; nothing is added to the child profile. */
export function WuduCharacterChoice({
  color,
  onPick,
  title = "কে অজু করবে?",
}: {
  color: ChildColor;
  onPick: (character: CharacterVariant) => void;
  /** The question a lesson file may set for its own game. */
  title?: string;
}) {
  const cloth = childColorVar(color);
  return (
    <div className="flex h-full flex-col justify-center gap-6 px-5 py-6" data-testid="wudu-character-choice">
      <div className="text-center">
        <h1 className="text-heading font-bold">{title}</h1>
        <p className="mt-2 text-2xl text-muted-foreground">একজনকে বেছে নাও</p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {(["noor", "amina"] as const).map((variant) => (
          <Button
            key={variant}
            type="button"
            variant="soft"
            size="child"
            onClick={() => {
              audioManager.unlock();
              onPick(variant);
            }}
            className="h-auto min-h-64 flex-col gap-2 rounded-[2rem] bg-card px-3 py-4 text-card-foreground"
          >
            <WuduChildFigure variant={variant} cloth={cloth} className="h-44 w-full" />
            <span>{variant === "noor" ? "নূর" : "আমিনা"}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}

export function WuduSequenceStep({
  step,
  character,
  color,
  onReady,
  onWaterSaved,
}: {
  step: StepOf<"wudu_sequence">;
  character: CharacterVariant;
  color: ChildColor;
  onReady: () => void;
  onWaterSaved: (saved: boolean) => void;
}) {
  const [state, setState] = useState(() => initialWuduState(step.items));
  const stateRef = useRef(state);
  const current = step.items[state.itemIndex];
  const feedback = useAnswerFeedback();

  function tapPart(part: WuduPart) {
    audioManager.unlock();
    const snapshot = stateRef.current;
    const currentItem = step.items[snapshot.itemIndex];
    if (snapshot.complete || !currentItem) return;

    // Several actions use the face area (mouth, nose, face); the current item owns that tap.
    const target =
      currentItem.part === part
        ? currentItem
        : step.items.slice(snapshot.itemIndex).find((item) => item.part === part);
    const result = applyWuduTap(snapshot, step.items, target?.id ?? part);
    stateRef.current = result.state;
    setState(result.state);

    if (!result.correct) {
      // The retry line is spoken only when its words and the hint are shown.
      if (result.state.hint) feedback.wrong();
      return;
    }
    feedback.clear();
    tapCorrect();
    const named = audioManager.playVoice(voiceSrc(currentItem.voice));
    if (result.state.complete) {
      feedback.right(named);
      onWaterSaved(waterSaved(result.state));
      onReady();
    }
  }

  const capacity = waterCapacity(step.items);
  return (
    <div
      className="flex h-full flex-col gap-2 px-4 py-3"
      data-testid="wudu-step"
      data-guidance={step.guidance}
      data-complete={state.complete ? "true" : "false"}
    >
      <h1 className="text-center text-2xl font-bold">{step.prompt_bn}</h1>
      {showsPartName(step.guidance) && current && (
        <p className="text-center text-xl font-semibold">এখন: {current.label_bn}</p>
      )}
      <div className="min-h-0 flex-1">
        <LessonSceneHost
          name={step.scene}
          line={0}
          character={character}
          color={color}
          wudu={{
            items: step.items,
            highlightedPart: highlightedPart(step.items, state, step.guidance),
            water: state.water,
            waterCapacity: capacity,
            pourKey: state.pourKey,
            pouringPart: state.pouringPart,
            onPartTap: tapPart,
          }}
        />
      </div>
      <p className="min-h-8 text-center text-xl font-semibold" aria-live="polite">
        {state.complete
          ? "শাবাশ, অজু শেষ"
          : current
            ? `${toBanglaDigits(state.pour)} / ${toBanglaDigits(current.pours)}`
            : ""}
      </p>
      <RetryNote
        hint={state.hint ? step.hint_bn : null}
        say={feedback.retry}
        praise={feedback.praise}
      />
    </div>
  );
}

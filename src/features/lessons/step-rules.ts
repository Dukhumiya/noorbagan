import type { LessonStep } from "./lesson-schema";

/** Small rules of the lesson player, kept apart from the screens so they can be tested. */

/** The order in which tap items are shown: always mixed up, and the same on every visit. */
export function displayOrder<T>(items: readonly T[]): T[] {
  const shift = Math.ceil(items.length / 2);
  return [...items.slice(shift), ...items.slice(0, shift)];
}

/** True when `tappedId` is the next item of the sequence after `doneCount` right taps. */
export function isNextInSequence(
  items: readonly { id: string }[],
  doneCount: number,
  tappedId: string,
): boolean {
  return items[doneCount]?.id === tappedId;
}

/** Steps the child must do something in before "পরেরটি" opens. */
export function needsAction(step: LessonStep): boolean {
  return (
    step.type === "tap_sequence" ||
    step.type === "choose" ||
    step.type === "dua" ||
    step.type === "interactive_scene" ||
    step.type === "wudu_sequence" ||
    step.type === "card_order"
  );
}

/** The dua is heard this many times in a row. */
export const DUA_REPEATS = 1;

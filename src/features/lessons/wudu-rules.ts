/** Ordered wudu interactions and the water-saver rule. No React or three.js here. */

export const WUDU_PARTS = [
  "face",
  "arms",
  "head",
  "feet",
  "hands",
  "miswak",
  "right-arm",
  "left-arm",
  "right-foot",
  "left-foot",
] as const;
export type WuduPart = (typeof WUDU_PARTS)[number];

export const WUDU_GUIDANCE = ["highlight-name", "highlight", "hint", "none"] as const;
export type WuduGuidance = (typeof WUDU_GUIDANCE)[number];

export interface WuduItemRule {
  id: string;
  part: WuduPart;
  pours: number;
  water: boolean;
}

/** A little more water than the lesson needs; a careful child can finish with some left. */
export const WATER_SURPLUS_POURS = 6;

export interface WuduState {
  /** Index of the next ordered item. */
  itemIndex: number;
  /** Pours already done for that item. */
  pour: number;
  water: number;
  hint: boolean;
  complete: boolean;
  /** Changes for each water pour, so the scene can start a fresh particle stream. */
  pourKey: number;
  pouringPart: WuduPart | null;
}

export function waterCapacity(items: readonly WuduItemRule[]): number {
  return (
    items.reduce((total, item) => total + (item.water ? item.pours : 0), 0) +
    WATER_SURPLUS_POURS
  );
}

export function initialWuduState(items: readonly WuduItemRule[]): WuduState {
  return {
    itemIndex: 0,
    pour: 0,
    water: waterCapacity(items),
    hint: false,
    complete: false,
    pourKey: 0,
    pouringPart: null,
  };
}

export interface WuduTapResult {
  state: WuduState;
  correct: boolean;
  finishedPart: boolean;
}

/**
 * Tapping the current part gives one pour. A wrong or extra tap uses one water unit too,
 * but never stops the lesson. An empty jar still lets the child finish.
 */
export function applyWuduTap(
  state: WuduState,
  items: readonly WuduItemRule[],
  id: string,
): WuduTapResult {
  const current = items[state.itemIndex];
  if (state.complete || !current) return { state, correct: false, finishedPart: false };

  if (current.id !== id) {
    return {
      state: {
        ...state,
        water: Math.max(0, state.water - 1),
        hint: true,
        pouringPart: null,
      },
      correct: false,
      finishedPart: false,
    };
  }

  const nextPour = state.pour + 1;
  const finishedPart = nextPour >= current.pours;
  const nextIndex = finishedPart ? state.itemIndex + 1 : state.itemIndex;
  const complete = nextIndex >= items.length;
  return {
    state: {
      itemIndex: nextIndex,
      pour: finishedPart ? 0 : nextPour,
      water: Math.max(0, state.water - (current.water ? 1 : 0)),
      hint: false,
      complete,
      pourKey: state.pourKey + (current.water ? 1 : 0),
      pouringPart: current.water ? current.part : null,
    },
    correct: true,
    finishedPart,
  };
}

/** Which body part may glow under this day's guidance. */
export function highlightedPart(
  items: readonly WuduItemRule[],
  state: WuduState,
  guidance: WuduGuidance,
): WuduPart | null {
  if (state.complete) return null;
  const current = items[state.itemIndex];
  if (!current) return null;
  if (guidance === "highlight-name" || guidance === "highlight") return current.part;
  if (guidance === "hint" && state.hint) return current.part;
  return null;
}

export function showsPartName(guidance: WuduGuidance): boolean {
  return guidance === "highlight-name";
}

/** The bonus flower is earned only by a finished lesson with water left. */
export function waterSaved(state: WuduState): boolean {
  return state.complete && state.water > 0;
}

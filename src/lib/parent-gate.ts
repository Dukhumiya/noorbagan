import { toBanglaDigits } from "./bangla";

/** The parent gate asks one multiplication question a young child cannot answer yet. */
export interface GateQuestion {
  a: number;
  b: number;
}

export const GATE_MIN_FACTOR = 2;
export const GATE_MAX_FACTOR = 9;
/** 9 × 9 = 81, so an answer never needs more than two digits. */
export const GATE_MAX_ANSWER_LENGTH = 2;

function pickFactor(random: () => number): number {
  const span = GATE_MAX_FACTOR - GATE_MIN_FACTOR + 1;
  return GATE_MIN_FACTOR + Math.min(span - 1, Math.floor(random() * span));
}

export function makeGateQuestion(random: () => number = Math.random): GateQuestion {
  return { a: pickFactor(random), b: pickFactor(random) };
}

export function formatGateQuestion(question: GateQuestion): string {
  return `${toBanglaDigits(question.a)} × ${toBanglaDigits(question.b)} = ?`;
}

/** `typed` holds the ASCII digits tapped on the number pad. */
export function isGateAnswerCorrect(question: GateQuestion, typed: string): boolean {
  if (!/^[0-9]{1,2}$/.test(typed)) return false;
  return Number(typed) === question.a * question.b;
}

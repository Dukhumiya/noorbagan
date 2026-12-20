import common from "@/content/voice-common.json";

import { audioManager, type VoiceResult } from "./audio-manager";
import { voiceSrc } from "./voice-src";

export type FeedbackKind = "praise" | "retry" | "reward";
export interface SpokenLine {
  id: string;
  text: string;
}

const lines: Record<string, { text: string }> = common;

/** The common lines of one kind, e.g. every "common/praise-*". */
export function feedbackLines(kind: FeedbackKind): SpokenLine[] {
  return Object.entries(lines)
    .filter(([id]) => id.startsWith(`common/${kind}-`))
    .map(([id, line]) => ({ id, text: line.text }));
}

export function commonLine(id: string): SpokenLine {
  return { id, text: lines[id]?.text ?? "" };
}

/** The phrase a line opens with, e.g. "মাশাআল্লাহ" in "মাশাআল্লাহ! খুব সুন্দর হয়েছে।". */
export function openingPhrase(text: string): string {
  return text.split(/[!?।,\s]/u)[0] ?? "";
}

/**
 * One line of a kind, picked at random. With `previous` (the line said just before), a line
 * that opens with the same phrase is left out, so the child never hears
 * "মাশাআল্লাহ! … মাশাআল্লাহ! …" back to back.
 */
export function pickFeedback(
  kind: FeedbackKind,
  random: () => number = Math.random,
  previous?: string | null,
): SpokenLine {
  const all = feedbackLines(kind);
  const fresh = previous
    ? all.filter((line) => openingPhrase(line.text) !== openingPhrase(previous))
    : all;
  const choices = fresh.length > 0 ? fresh : all;
  return choices[Math.floor(random() * choices.length)] ?? choices[0] ?? { id: "", text: "" };
}

let lastFeedback: string | null = null;

/** The text of the praise or retry line said last, for choosing the line that follows it. */
export function lastFeedbackText(): string | null {
  return lastFeedback;
}

/** Picks the line for an answer just given, never opening like the one before, and remembers it. */
export function nextFeedback(kind: FeedbackKind): SpokenLine {
  const line = pickFeedback(kind, Math.random, lastFeedback);
  lastFeedback = line.text;
  return line;
}

/**
 * Says a line after the child's tap. With `after`, it waits for that clip (an item's own
 * name) and stays silent if the clip was cut off by a new step.
 */
export function sayLine(line: SpokenLine, after?: Promise<VoiceResult>): void {
  if (!line.id) return;
  if (!after) {
    void audioManager.playVoice(voiceSrc(line.id));
    return;
  }
  void after.then((result) => {
    if (result !== "stopped") void audioManager.playVoice(voiceSrc(line.id));
  });
}

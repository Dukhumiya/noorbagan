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

/** One line of a kind, picked at random. */
export function pickFeedback(kind: FeedbackKind, random: () => number = Math.random): SpokenLine {
  const choices = feedbackLines(kind);
  return choices[Math.floor(random() * choices.length)] ?? choices[0] ?? { id: "", text: "" };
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

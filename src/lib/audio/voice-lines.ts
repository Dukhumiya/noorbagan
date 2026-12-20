import type { Dua } from "../../features/lessons/duas";
import type { Lesson } from "../../features/lessons/lesson-schema";

import { arabicSpeakable, SPEAK_AS, speakable } from "./pronunciation";
import { isVoiceRole, voiceRole, type VoiceUse } from "./voice-roles";
import { ARABIC_VOICE, ARABIC_VOICE_STYLE, VOICE_STYLE, voiceFor, type VoiceRole } from "./voices";

/**
 * Every voice id in the app with the exact text shown on screen for it.
 * "tts" lines are Bangla, spoken by the voice of their role. "arabic" lines are Arabic
 * letters, words and numbers, duas, Qur'an words and salah recitations: only the Arabic voice
 * reads them, and each stays unreviewed until a teacher or qari has checked its clip.
 */
export interface VoiceLine {
  id: string;
  /** The text on screen for this clip. */
  text: string;
  role: VoiceRole;
  /** What is sent to the voice. */
  speak: string;
  kind: "tts" | "arabic";
  /** An Arabic clip is generated and not yet checked by a teacher or qari. */
  reviewed?: false;
  game?: string;
  lesson?: string;
  arabic?: string;
  pronunciation_bn?: string;
  reader?: "qari" | "teacher";
}

export interface CommonLines {
  [id: string]: { text: string; role: string };
}
export interface HealthyUseContent {
  break_bn: string;
  break_voice: string;
  prayer_bn: string;
  prayers: Record<string, string>;
}

const ARABIC = /[\u0600-\u06FF]/;

/** The clip a salah pause plays for one prayer. */
export function prayerVoiceId(prayer: string): string {
  return `healthy-use-prayer-${prayer}`;
}

/** The sample clip that lets the owner hear one SPEAK_AS pair. */
export function pronunciationSampleId(index: number): string {
  return `dev/pron-${index + 1}`;
}

export function collectVoiceLines(input: {
  lessons: readonly Lesson[];
  duas: readonly Dua[];
  healthy: HealthyUseContent;
  common: CommonLines;
}): VoiceLine[] {
  const lines = new Map<string, VoiceLine>();

  const say = (
    id: string | undefined,
    text: string | undefined,
    use: VoiceUse,
    where: { game?: string; lesson?: string } = {},
    role?: VoiceRole,
  ) => {
    if (id === undefined || text === undefined || lines.has(id)) return;
    // A label written in Arabic (a letter, a number) is reading practice: the Arabic voice reads it.
    if (ARABIC.test(text)) {
      arabic(id, { arabic: text, pronunciation_bn: "", reader: "teacher" }, where);
      return;
    }
    lines.set(id, {
      id,
      text,
      role: role ?? voiceRole(id, use),
      speak: speakable(text),
      kind: "tts",
      ...where,
    });
  };

  const arabic = (
    id: string,
    words: { arabic: string; pronunciation_bn: string; reader: "qari" | "teacher" },
    where: { game?: string; lesson?: string } = {},
  ) => {
    const known = lines.get(id);
    if (known?.kind === "arabic") return;
    lines.set(id, {
      id,
      text: words.arabic,
      role: "noor",
      speak: arabicSpeakable(words.arabic),
      kind: "arabic",
      reviewed: false,
      ...where,
      ...words,
    });
  };

  const words = (
    from: { arabic: string; pronunciation_bn: string },
    reader: "qari" | "teacher",
  ) => ({ arabic: from.arabic, pronunciation_bn: from.pronunciation_bn, reader });

  const duaWords = (dua: Dua) => ({
    arabic: dua.lines.map((line) => line.arabic).join(" "),
    pronunciation_bn: dua.lines.map((line) => line.pronunciation_bn).join(" "),
    reader: "qari" as const,
  });

  for (const lesson of input.lessons) {
    const where = { game: lesson.game, lesson: lesson.id };
    const other: VoiceUse = { step: "other" };
    for (const step of lesson.steps) {
      switch (step.type) {
        case "intro":
          say(step.voice, step.subtitle_bn, { step: "intro", character: step.character }, where);
          break;
        case "watch":
          for (const line of step.narration)
            say(line.voice, line.subtitle_bn, { step: "story" }, where);
          break;
        case "mirror":
          say(step.voice, `${step.title_bn} ${step.note_bn}`, other, where);
          break;
        case "card_order":
        case "tap_sequence":
        case "wudu_sequence":
          say(step.voice, step.prompt_bn, other, where);
          for (const item of step.items) say(item.voice, item.label_bn, other, where);
          break;
        case "interactive_scene":
          say(step.voice, step.prompt_bn, other, where);
          for (const item of step.items) say(item.voice, item.label_bn, other, where);
          say(step.day_four_voice, step.day_four_bn, other, where);
          break;
        case "choose":
          say(step.voice, step.prompt_bn, other, where);
          break;
        case "recite":
          for (const part of step.parts) {
            const dua = input.duas.find((entry) => entry.id === part.dua);
            if (dua) arabic(dua.voice, duaWords(dua), where);
            else say(part.voice, part.label_bn, other, where);
          }
          break;
        case "dua":
          arabic(step.voice, words(step, "qari"), where);
          if (step.reminder) arabic(step.reminder.voice, words(step.reminder, "qari"), where);
          break;
        case "glyph_card":
          arabic(step.voice, words(step, "teacher"), where);
          break;
        case "mission":
          say(step.voice, step.task_bn, { step: "mission" }, where);
          break;
        case "rest":
          say(step.story_voice, lesson.meal_content?.story_bn, { step: "story" }, where);
          say(step.opening_voice, step.prompt_bn, { step: "story" }, where);
          break;
        case "reward":
          break;
      }
    }
  }

  for (const dua of input.duas) arabic(dua.voice, duaWords(dua));

  say(input.healthy.break_voice, input.healthy.break_bn, { step: "other" });
  for (const [prayer, name] of Object.entries(input.healthy.prayers))
    say(prayerVoiceId(prayer), input.healthy.prayer_bn.replace("{prayer}", name), {
      step: "other",
    });

  // A common line names its speaker in voice-common.json.
  for (const [id, line] of Object.entries(input.common))
    say(id, line.text, { step: "other" }, {}, isVoiceRole(line.role) ? line.role : undefined);

  SPEAK_AS.forEach(([written], index) =>
    say(pronunciationSampleId(index), `আমরা বলি ${written}।`, { step: "other" }),
  );

  return [...lines.values()];
}

/** The clips of step 1: home, greetings, feedback, healthy use and pronunciation samples. */
export function isStepOneLine(line: VoiceLine): boolean {
  return /^(common\/|healthy-use-|dev\/)/.test(line.id);
}

/** The voice and speaking style a line is generated with. */
export function lineVoice(line: VoiceLine): { voice: string; style: string; speaker: string } {
  return line.kind === "arabic"
    ? { voice: ARABIC_VOICE, style: ARABIC_VOICE_STYLE, speaker: "arabic" }
    : { voice: voiceFor(line.role), style: VOICE_STYLE[line.role], speaker: line.role };
}

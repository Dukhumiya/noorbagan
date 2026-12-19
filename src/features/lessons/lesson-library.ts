import games from "@/content/games.json";
import type { GardenItemId } from "@/game/garden-items";

import { duaErrors, getDua } from "./duas";
import { lessonSchema, type Lesson, type StepOf } from "./lesson-schema";

/**
 * Every lesson file, read once. They ship inside the app so a lesson works offline.
 * A file that does not fit the lesson format is left out and listed in `lessonErrors`.
 */
const files = import.meta.glob<unknown>("/src/content/lessons/*/*.json", {
  eager: true,
  import: "default",
});

const lessons: Lesson[] = [];
export const lessonErrors: string[] = [...duaErrors];

for (const [path, raw] of Object.entries(files)) {
  const parsed = lessonSchema.safeParse(raw);
  const [game, file] = path.split("/").slice(-2);
  if (!parsed.success) {
    lessonErrors.push(`${path}: ${parsed.error.issues.map((issue) => issue.message).join("; ")}`);
  } else if (parsed.data.game !== game || `${parsed.data.id}.json` !== file) {
    lessonErrors.push(`${path}: id and game must match the file and its folder`);
  } else if (lessons.some((lesson) => lesson.id === parsed.data.id)) {
    lessonErrors.push(`${path}: lesson id is used twice`);
  } else {
    // Words said in a posture must exist in duas.json.
    for (const step of parsed.data.steps) {
      if (step.type !== "recite") continue;
      for (const part of step.parts) {
        if (part.dua !== undefined && !getDua(part.dua))
          lessonErrors.push(`${path}: dua "${part.dua}" is not in duas.json`);
      }
    }
    lessons.push(parsed.data);
  }
}

export const allLessons: readonly Lesson[] = lessons;

/** Games whose lessons are handed out as "today's lesson", in order of preference. */
export const ACTIVE_GAMES: readonly string[] = games.active_games;

/** The Bangla name of a game, for the Parent Area. */
export function gameTitle(game: string): string {
  return (games.titles as Record<string, string>)[game] ?? game;
}

export function getLesson(id: string): Lesson | undefined {
  return lessons.find((lesson) => lesson.id === id);
}

export function rewardOf(lesson: Lesson): StepOf<"reward"> | undefined {
  return lesson.steps.find((step): step is StepOf<"reward"> => step.type === "reward");
}

export function hasMission(lesson: Lesson): boolean {
  return lesson.steps.some((step) => step.type === "mission");
}

export function gardenItemOfLesson(lessonId: string): GardenItemId | undefined {
  const lesson = getLesson(lessonId);
  return lesson ? rewardOf(lesson)?.garden_item : undefined;
}

/** Where the recording of a voice id lives. */
export function voiceSrc(voiceId: string): string {
  return `/audio/voice/${voiceId}.mp3`;
}

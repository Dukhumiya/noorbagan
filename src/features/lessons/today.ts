import { AGE_BANDS, type AgeBand } from "@/lib/family/child-rules";

import { gameTitle } from "./lesson-library";
import type { Lesson } from "./lesson-schema";

/**
 * Rules for which lessons a child may open and which one is suggested. Every daily lesson
 * of an active game is open at any time; "today's lesson" is only a suggestion.
 */
export interface FinishedRow {
  lessonId: string;
  completedAt: string;
  /** Best stars so far, when the caller has them. */
  stars?: number;
}

export type Today =
  /** The lesson suggested to the child now. */
  | { kind: "lesson"; lesson: Lesson; from: "parent" | "auto" }
  /** Every lesson for this age is finished: the child replays a favourite. */
  | { kind: "all-done" }
  /** No lesson is made for this child's age yet. */
  | { kind: "none" };

/** A lesson a parent suggested for one day; it holds on that day only. */
export interface LessonChoice {
  lessonId?: string | null | undefined;
  day?: string | null | undefined;
}

/** The calendar day on the child's own phone. */
export function localDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

const isDaily = (lesson: Lesson, activeGames: readonly string[]) =>
  lesson.mode !== "meal" && activeGames.includes(lesson.game);

/**
 * Any daily lesson of an active game may be opened, finished or not and whatever the
 * child's age band. Meal lessons and unknown ids may not.
 */
export function canPlayLesson(
  lessonId: string,
  lessons: readonly Lesson[],
  activeGames: readonly string[],
): boolean {
  return lessons.some((lesson) => lesson.id === lessonId && isDaily(lesson, activeGames));
}

/**
 * The suggestion: the parent's suggestion for today when it is a lesson that can be played
 * (a finished one too, for repetition), otherwise the lowest unfinished day_order among
 * the active games that fits the child's age band. Finishing a lesson today never closes
 * the day; the next one is suggested straight away.
 */
export function pickTodaysLesson(
  lessons: readonly Lesson[],
  activeGames: readonly string[],
  ageBand: AgeBand,
  finished: readonly FinishedRow[],
  now: Date,
  chosen?: LessonChoice,
): Today {
  if (chosen?.lessonId && chosen.day === localDay(now)) {
    const picked = lessons.find(
      (lesson) => lesson.id === chosen.lessonId && isDaily(lesson, activeGames),
    );
    if (picked) return { kind: "lesson", lesson: picked, from: "parent" };
  }

  const done = new Set(finished.map((row) => row.lessonId));
  const fitting = lessons.filter(
    (lesson) => isDaily(lesson, activeGames) && lesson.age_bands.includes(ageBand),
  );
  if (fitting.length === 0) return { kind: "none" };
  const next = fitting
    .filter((lesson) => !done.has(lesson.id))
    .sort(
      (a, b) =>
        a.day_order - b.day_order ||
        activeGames.indexOf(a.game) - activeGames.indexOf(b.game) ||
        a.id.localeCompare(b.id),
    )[0];

  return next ? { kind: "lesson", lesson: next, from: "auto" } : { kind: "all-done" };
}

export interface GameLesson {
  lesson: Lesson;
  done: boolean;
  /** Best stars, 0 until the lesson is finished. */
  stars: number;
  fitsAge: boolean;
}

export interface GameLessons {
  game: string;
  title: string;
  /** True when at least one lesson of the game is made for the child's age. */
  fitsAge: boolean;
  /** For a game that does not fit: made for older or for younger children. Never a lock. */
  audience: "fits" | "older" | "younger";
  lessons: GameLesson[];
  doneCount: number;
  totalStars: number;
}

/**
 * "সব খেলা": every active game with all its daily lessons in day order, each with done and
 * best stars. Games that fit the child's age come first; the rest follow, marked but open.
 */
export function allGamesForChild(
  lessons: readonly Lesson[],
  activeGames: readonly string[],
  ageBand: AgeBand,
  finished: readonly FinishedRow[],
): GameLessons[] {
  const stars = new Map(finished.map((row) => [row.lessonId, row.stars ?? 0]));
  const age = AGE_BANDS.indexOf(ageBand);
  const games = activeGames
    .map((game): GameLessons => {
      const list = lessons
        .filter((lesson) => lesson.game === game && lesson.mode !== "meal")
        .sort((a, b) => a.day_order - b.day_order || a.id.localeCompare(b.id))
        .map((lesson) => ({
          lesson,
          done: stars.has(lesson.id),
          stars: stars.get(lesson.id) ?? 0,
          fitsAge: lesson.age_bands.includes(ageBand),
        }));
      const fitsAge = list.some((entry) => entry.fitsAge);
      const youngest = Math.min(
        ...list.flatMap((entry) => entry.lesson.age_bands.map((band) => AGE_BANDS.indexOf(band))),
      );
      return {
        game,
        title: gameTitle(game),
        fitsAge,
        audience: fitsAge ? "fits" : youngest > age ? "older" : "younger",
        lessons: list,
        doneCount: list.filter((entry) => entry.done).length,
        totalStars: list.reduce((sum, entry) => sum + entry.stars, 0),
      };
    })
    .filter((entry) => entry.lessons.length > 0);
  return [...games.filter((entry) => entry.fitsAge), ...games.filter((entry) => !entry.fitsAge)];
}

import type { AgeBand } from "@/lib/family/child-rules";

import type { Lesson } from "./lesson-schema";

/** Rules for "today's lesson": one lesson per child per day, and replays of finished ones. */
export interface FinishedRow {
  lessonId: string;
  completedAt: string;
}

export type Today =
  /** A lesson waits for the child today. */
  | { kind: "lesson"; lesson: Lesson }
  /** Today's lesson is finished: nothing new until tomorrow. */
  | { kind: "done" }
  /** No unfinished lesson fits this child. */
  | { kind: "none" };

/** A lesson a parent chose for one day; it holds on that day only. */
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

/**
 * Picks the lesson for today: the lowest unfinished day_order among the active games that
 * fits the child's age band. Once a lesson has been finished today, the day is over.
 * A parent's choice for today replaces the automatic pick, when it is still an unfinished
 * lesson that fits the child.
 */
export function pickTodaysLesson(
  lessons: readonly Lesson[],
  activeGames: readonly string[],
  ageBand: AgeBand,
  finished: readonly FinishedRow[],
  now: Date,
  chosen?: LessonChoice,
): Today {
  const today = localDay(now);
  finished = finished.filter((row) =>
    lessons.some((lesson) => lesson.id === row.lessonId && lesson.mode !== "meal"),
  );
  if (finished.some((row) => localDay(new Date(row.completedAt)) === today))
    return { kind: "done" };

  const done = new Set(finished.map((row) => row.lessonId));
  const open = lessons.filter(
    (lesson) =>
      lesson.mode !== "meal" &&
      activeGames.includes(lesson.game) &&
      lesson.age_bands.includes(ageBand) &&
      !done.has(lesson.id),
  );
  if (chosen?.lessonId && chosen.day === today) {
    const picked = open.find((lesson) => lesson.id === chosen.lessonId);
    if (picked) return { kind: "lesson", lesson: picked };
  }
  const next = [...open]
    .sort(
      (a, b) =>
        a.day_order - b.day_order ||
        activeGames.indexOf(a.game) - activeGames.indexOf(b.game) ||
        a.id.localeCompare(b.id),
    )[0];

  return next ? { kind: "lesson", lesson: next } : { kind: "none" };
}

/** A child may open today's lesson, or replay one already finished. Nothing else. */
export function canPlayLesson(
  lessonId: string,
  today: Today,
  finished: readonly FinishedRow[],
): boolean {
  if (finished.some((row) => row.lessonId === lessonId)) return true;
  return today.kind === "lesson" && today.lesson.id === lessonId;
}

export interface GameLessons {
  game: string;
  lessons: { lesson: Lesson; done: boolean }[];
}

/** For the Parent Area: each active game with the lessons that fit the child, done or not. */
export function lessonsByGame(
  lessons: readonly Lesson[],
  activeGames: readonly string[],
  ageBand: AgeBand,
  finished: readonly FinishedRow[],
): GameLessons[] {
  const done = new Set(finished.map((row) => row.lessonId));
  return activeGames
    .map((game) => ({
      game,
      lessons: lessons
        .filter(
          (lesson) =>
            lesson.game === game && lesson.mode !== "meal" && lesson.age_bands.includes(ageBand),
        )
        .sort((a, b) => a.day_order - b.day_order || a.id.localeCompare(b.id))
        .map((lesson) => ({ lesson, done: done.has(lesson.id) })),
    }))
    .filter((entry) => entry.lessons.length > 0);
}

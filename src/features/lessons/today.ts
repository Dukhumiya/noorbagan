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

/** The calendar day on the child's own phone. */
export function localDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * Picks the lesson for today: the lowest unfinished day_order among the active games that
 * fits the child's age band. Once a lesson has been finished today, the day is over.
 */
export function pickTodaysLesson(
  lessons: readonly Lesson[],
  activeGames: readonly string[],
  ageBand: AgeBand,
  finished: readonly FinishedRow[],
  now: Date,
): Today {
  const today = localDay(now);
  finished = finished.filter((row) =>
    lessons.some((lesson) => lesson.id === row.lessonId && lesson.mode !== "meal"),
  );
  if (finished.some((row) => localDay(new Date(row.completedAt)) === today))
    return { kind: "done" };

  const done = new Set(finished.map((row) => row.lessonId));
  const next = lessons
    .filter(
      (lesson) =>
        lesson.mode !== "meal" &&
        activeGames.includes(lesson.game) &&
        lesson.age_bands.includes(ageBand) &&
        !done.has(lesson.id),
    )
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

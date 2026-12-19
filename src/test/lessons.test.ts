import { describe, expect, it } from "vitest";

import { allLessons, getLesson, lessonErrors, rewardOf } from "@/features/lessons/lesson-library";
import { lessonSchema, STEP_TYPES, type Lesson } from "@/features/lessons/lesson-schema";
import { getLessonScene } from "@/features/lessons/scene-registry";
import { displayOrder, isNextInSequence } from "@/features/lessons/step-rules";
import { canPlayLesson, pickTodaysLesson } from "@/features/lessons/today";
import { GARDEN_SLOTS, gardenPlacements } from "@/game/garden-items";
import { confirmMissionRow, mergeProgress } from "@/lib/progress/progress-rules";

function lesson(id: string, game: string, dayOrder: number, ageBands: Lesson["age_bands"]): Lesson {
  return {
    id,
    game,
    title_bn: id,
    age_bands: ageBands,
    day_order: dayOrder,
    verified: false,
    mode: "daily",
    steps: [{ type: "reward", stars: 1, garden_item: "lantern" }],
  };
}

const NOW = new Date(2026, 11, 19, 10, 0);
const YESTERDAY = new Date(2026, 11, 18, 18, 0).toISOString();

describe("lesson files", () => {
  it("all fit the lesson format and name scenes that exist", () => {
    expect(lessonErrors).toEqual([]);
    for (const entry of allLessons) {
      for (const step of entry.steps) {
        if (step.type === "watch" || step.type === "wudu_sequence")
          expect(getLessonScene(step.scene)).toBeDefined();
      }
    }
  });

  it("the sample lesson uses every step type and is not yet verified", () => {
    const sample = getLesson("hello-salam");
    expect(new Set(sample?.steps.map((step) => step.type))).toEqual(new Set(STEP_TYPES));
    expect(sample?.verified).toBe(false);
  });

  it("refuses 0 stars and a lesson that does not end with its reward", () => {
    const base = lesson("a", "g", 1, ["4-5"]);
    expect(lessonSchema.safeParse(base).success).toBe(true);
    expect(
      lessonSchema.safeParse({
        ...base,
        steps: [{ type: "reward", stars: 0, garden_item: "lantern" }],
      }).success,
    ).toBe(false);
    expect(
      lessonSchema.safeParse({
        ...base,
        steps: [...base.steps, { type: "mission", task_bn: "কাজ" }],
      }).success,
    ).toBe(false);
  });
});

describe("today's lesson", () => {
  const lessons = [
    lesson("b2", "b", 2, ["4-5"]),
    lesson("a1", "a", 1, ["4-5"]),
    lesson("b1", "b", 1, ["4-5"]),
    lesson("old1", "old", 1, ["4-5"]),
    lesson("big1", "a", 1, ["9-12"]),
  ];
  const games = ["a", "b"];

  it("is the next unfinished day_order for the child's age band across active games", () => {
    expect(pickTodaysLesson(lessons, games, "4-5", [], NOW)).toMatchObject({
      lesson: { id: "a1" },
    });
    const finished = [{ lessonId: "a1", completedAt: YESTERDAY }];
    expect(pickTodaysLesson(lessons, games, "4-5", finished, NOW)).toMatchObject({
      lesson: { id: "b1" },
    });
    expect(pickTodaysLesson(lessons, games, "9-12", [], NOW)).toMatchObject({
      lesson: { id: "big1" },
    });
    expect(pickTodaysLesson(lessons, games, "1-3", [], NOW)).toEqual({ kind: "none" });
  });

  it("offers nothing new once a lesson was finished today", () => {
    const finished = [{ lessonId: "a1", completedAt: new Date(2026, 11, 19, 8, 0).toISOString() }];
    const today = pickTodaysLesson(lessons, games, "4-5", finished, NOW);
    expect(today).toEqual({ kind: "done" });
    expect(canPlayLesson("b1", today, finished)).toBe(false);
    expect(canPlayLesson("a1", today, finished)).toBe(true);
  });

  it("lets a child open only today's lesson or a finished one", () => {
    const today = pickTodaysLesson(lessons, games, "4-5", [], NOW);
    expect(canPlayLesson("a1", today, [])).toBe(true);
    expect(canPlayLesson("b1", today, [])).toBe(false);
  });
});

describe("tap sequence", () => {
  it("shows the items mixed up and accepts only the next one", () => {
    const items = [{ id: "one" }, { id: "two" }, { id: "three" }];
    expect(displayOrder(items)).not.toEqual(items);
    expect(displayOrder(items)).toHaveLength(3);
    expect(isNextInSequence(items, 0, "two")).toBe(false);
    expect(isNextInSequence(items, 0, "one")).toBe(true);
    expect(isNextInSequence(items, 1, "two")).toBe(true);
  });
});

describe("garden rewards", () => {
  it("gives one item per finished lesson, golden once the mission is confirmed", () => {
    const sample = getLesson("hello-salam");
    const item = sample ? rewardOf(sample)?.garden_item : undefined;
    const row = mergeProgress(undefined, { childId: "c", lessonId: "hello-salam", stars: 3 }, 1);
    const itemOf = () => item;

    expect(gardenPlacements([row], itemOf)).toMatchObject([{ item: "flower_bed", golden: false }]);
    expect(gardenPlacements([confirmMissionRow(row, 2)], itemOf)).toMatchObject([{ golden: true }]);
    expect(confirmMissionRow({ ...row, synced: true }, 2).synced).toBe(false);
  });

  it("adds one bonus flower when a wudu lesson saved water", () => {
    const row = mergeProgress(
      undefined,
      { childId: "c", lessonId: "wudu-day-1", stars: 3, waterSaved: true },
      1,
    );
    const placed = gardenPlacements([row], () => "fountain");
    expect(placed.map((entry) => entry.item)).toEqual(["fountain", "flower_bed"]);
    expect(placed[1]?.lessonId).toBe("wudu-day-1:water-flower");
  });

  it("keeps every item on its own spot", () => {
    const rows = Array.from({ length: GARDEN_SLOTS.length + 3 }, (_, index) => ({
      lessonId: `l${String(index).padStart(2, "0")}`,
      completedAt: new Date(2026, 0, index + 1).toISOString(),
      missionConfirmed: false,
    }));
    const placed = gardenPlacements(rows, () => "lantern");
    expect(placed).toHaveLength(GARDEN_SLOTS.length);
    expect(new Set(placed.map((p) => `${p.x},${p.z}`)).size).toBe(GARDEN_SLOTS.length);
    expect(gardenPlacements(rows.slice(0, 2), () => "lantern")[0]).toMatchObject({
      x: GARDEN_SLOTS[0]?.[0],
      z: GARDEN_SLOTS[0]?.[1],
    });
  });
});

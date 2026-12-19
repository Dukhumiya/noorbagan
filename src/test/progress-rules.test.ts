import { describe, expect, it } from "vitest";

import {
  clampStars,
  mergeProgress,
  msUntilNextSync,
  pendingBatches,
  toRemoteRow,
  type LocalProgress,
} from "@/lib/progress/progress-rules";

const row = (over: Partial<LocalProgress>): LocalProgress => ({
  key: "c1:l1",
  childId: "c1",
  lessonId: "l1",
  completedAt: "2026-01-01T00:00:00.000Z",
  stars: 2,
  missionConfirmed: false,
  waterSaved: false,
  synced: false,
  updatedAt: 1,
  ...over,
});

describe("progress sync", () => {
  it("contacts Supabase at most once per minute", () => {
    expect(msUntilNextSync(100_000, 0)).toBe(0);
    expect(msUntilNextSync(100_000, 90_000)).toBe(50_000);
    expect(msUntilNextSync(150_000, 90_000)).toBe(0);
    // A clock set backwards never delays a sync by more than a minute.
    expect(msUntilNextSync(1_000, 900_000)).toBe(60_000);
  });

  it("keeps stars between 1 and 3", () => {
    expect(clampStars(0)).toBe(1);
    expect(clampStars(2)).toBe(2);
    expect(clampStars(9)).toBe(3);
  });

  it("marks a new write as unsent and keeps the best result", () => {
    const merged = mergeProgress(row({ stars: 3, synced: true, missionConfirmed: true }), { childId: "c1", lessonId: "l1", stars: 1 }, 500);
    expect(merged).toMatchObject({ stars: 3, synced: false, missionConfirmed: true, updatedAt: 500 });
    expect(merged.completedAt).toBe("2026-01-01T00:00:00.000Z");
    expect(mergeProgress(undefined, { childId: "c1", lessonId: "l2", stars: 2 }, 0).missionConfirmed).toBe(false);
  });

  it("sends only unsent rows of this family's children, in batches", () => {
    const rows = [
      row({ key: "c1:a", lessonId: "a" }),
      row({ key: "c1:b", lessonId: "b", synced: true }),
      row({ key: "c1:c", lessonId: "c" }),
      row({ key: "c1:d", lessonId: "d" }),
      row({ key: "gone:a", childId: "gone", lessonId: "a" }),
    ];
    const batches = pendingBatches(rows, new Set(["c1"]), 2);
    expect(batches.map((batch) => batch.map((item) => item.lessonId))).toEqual([["a", "c"], ["d"]]);
  });

  it("writes the columns of the progress table", () => {
    expect(toRemoteRow(row({}))).toEqual({
      child_id: "c1",
      lesson_id: "l1",
      completed_at: "2026-01-01T00:00:00.000Z",
      stars: 2,
      mission_confirmed: false,
      water_saved: false,
    });
  });

  it("keeps a water-saved bonus on replay", () => {
    const saved = mergeProgress(
      row({ waterSaved: true }),
      { childId: "c1", lessonId: "l1", stars: 1, waterSaved: false },
      500,
    );
    expect(saved.waterSaved).toBe(true);
    expect(toRemoteRow(saved).water_saved).toBe(true);
  });
});

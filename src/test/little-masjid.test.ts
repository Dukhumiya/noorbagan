import { describe, expect, it } from "vitest";

import { allDuas, getDua } from "@/features/lessons/duas";
import { allLessons, gardenItemOfLesson, lessonErrors } from "@/features/lessons/lesson-library";
import { genderNote, salahContentVerified, salahPostures } from "@/features/lessons/salah-content";
import {
  GARDEN_SLOTS,
  MASJID_PIECES,
  gardenPlacements,
  masjidPieceCount,
  rewardName,
} from "@/game/garden-items";
import { SALAH_JOINTS, SALAH_POSES, SALAH_POSE_POINTS, salahTurn } from "@/game/salah-poses";

const masjid = allLessons
  .filter((lesson) => lesson.game === "little-masjid")
  .sort((a, b) => a.day_order - b.day_order);
const row = (lessonId: string, day: number, missionConfirmed = false) => ({
  lessonId,
  completedAt: `2026-12-${String(day).padStart(2, "0")}T10:00:00Z`,
  missionConfirmed,
});

describe("little-masjid lessons", () => {
  it("are eight unverified lessons for all three age groups, ending with the family mission", () => {
    expect(lessonErrors).toEqual([]);
    expect(masjid.map((lesson) => lesson.day_order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    for (const lesson of masjid) {
      expect(lesson.verified).toBe(false);
      expect(lesson.age_bands).toEqual(["4-5", "6-8", "9-12"]);
      const mission = lesson.steps.find((step) => step.type === "mission");
      expect(mission).toMatchObject({ task_bn: "আজ পরিবারের সাথে এক ওয়াক্ত সালাত পড়ি।" });
      expect(gardenItemOfLesson(lesson.id)).toBe("masjid_piece");
    }
  });

  it("teach one posture per lesson first, each followed by mirror mode", () => {
    const postures = masjid.slice(0, 6).map((lesson) => {
      const watch = lesson.steps[0];
      const mirror = lesson.steps[1];
      expect(watch).toMatchObject({ type: "watch", scene: "salah-pose" });
      expect(mirror).toMatchObject({ type: "mirror", title_bn: "এবার তুমি করো" });
      return mirror?.type === "mirror" ? mirror.posture : undefined;
    });
    expect(postures).toEqual([...SALAH_POSES]);
  });

  it("walk through two rak'ah with words that all come from duas.json, still unverified", () => {
    const used = new Set(
      masjid.flatMap((lesson) =>
        lesson.steps.flatMap((step) =>
          step.type === "recite" ? step.parts.flatMap((part) => (part.dua ? [part.dua] : [])) : [],
        ),
      ),
    );
    expect([...used].sort()).toEqual(
      ["fatihah", "ruku-tasbih", "sana", "sujud-tasbih", "takbir", "tashahhud"].sort(),
    );
    for (const id of used) expect(getDua(id)).toBeDefined();
    expect(allDuas.every((dua) => dua.verified === false)).toBe(true);
  });
});

describe("boys' and girls' posture differences", () => {
  it("are an unfilled flag for every posture and show nothing until filled", () => {
    expect(salahContentVerified).toBe(false);
    expect(salahPostures.map((posture) => posture.id)).toEqual([...SALAH_POSES]);
    for (const posture of salahPostures) {
      expect(posture.gender_difference.filled).toBe(false);
      expect(genderNote(posture.id, "noor")).toBeUndefined();
      expect(genderNote(posture.id, "amina")).toBeUndefined();
    }
  });
});

describe("salah postures", () => {
  it("place every joint on or above the ground, and only salam turns the head", () => {
    for (const pose of SALAH_POSES) {
      for (const joint of SALAH_JOINTS) expect(SALAH_POSE_POINTS[pose][joint][1]).toBeGreaterThanOrEqual(0);
      expect(salahTurn(pose, 0)).toBe(pose === "salam" ? "right" : "none");
    }
    expect(salahTurn("salam", 1)).toBe("left");
  });
});

describe("the masjid in the garden", () => {
  it("grows by one piece per finished lesson and never takes a reward spot", () => {
    const flowers = Array.from({ length: GARDEN_SLOTS.length }, (_, index) => row(`f${index}`, index + 1));
    const itemOf = (id: string) => (id.startsWith("f") ? ("flower_bed" as const) : gardenItemOfLesson(id));
    const rows = [...flowers, row("masjid-day-4", 20), row("masjid-day-1", 21, true)];
    expect(masjidPieceCount(rows, itemOf)).toBe(2);
    const placed = gardenPlacements(rows, itemOf);
    expect(placed.filter((entry) => entry.item === "flower_bed")).toHaveLength(GARDEN_SLOTS.length);
    expect(placed.filter((entry) => entry.item === "masjid_piece")).toEqual([
      expect.objectContaining({ pieces: 2, golden: true }),
    ]);
  });

  it("names the piece that was just built, ending with the lantern and the birds", () => {
    expect(MASJID_PIECES).toHaveLength(8);
    expect(rewardName("masjid_piece", 1)).toBe("মসজিদের মেঝে");
    expect(rewardName("masjid_piece", 7)).toBe("মসজিদের লণ্ঠন");
    expect(rewardName("masjid_piece", 8)).toBe("মসজিদের পাখি");
  });
});

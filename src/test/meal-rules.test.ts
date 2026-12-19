import { describe, it, expect } from "vitest";
import {
  mealEntry,
  mealEligible,
  mealKey,
  mealPlayDay,
  mealStars,
  mealTrees,
  finishMeal,
  washTap,
  rightHand,
  heldLongEnough,
  restVoice,
  type MealSession,
} from "@/lib/progress/meal-rules";
import { allLessons, getLesson, lessonErrors } from "@/features/lessons/lesson-library";
import { pickTodaysLesson } from "@/features/lessons/today";

const NOW = new Date(2026, 11, 19, 12);
function row(day: string, slot = 1): MealSession {
  return {
    key: mealKey("c", day, slot),
    id: `id-${day}-${slot}`,
    childId: "c",
    localDay: day,
    dailySlot: slot,
    startedAt: `${day}T09:00:00Z`,
    completedAt: `${day}T10:00:00Z`,
    stepIndex: 0,
    restAudioStarted: false,
    synced: true,
    updatedAt: 1,
  };
}
describe("meal rules", () => {
  it("only offers ages 1–5", () => {
    expect(mealEligible("1-3")).toBe(true);
    expect(mealEligible("4-5")).toBe(true);
    expect(mealEligible("6-8")).toBe(false);
    expect(mealEligible("9-12")).toBe(false);
  });
  it("reserves at most four slots per local day", () => {
    const rows = [1, 2, 3, 4].map((n) => row("2026-12-19", n));
    expect(mealEntry(rows, "c", NOW)).toEqual({ kind: "limit" });
    expect(mealEntry(rows.slice(0, 3), "c", NOW)).toEqual({
      kind: "new",
      slot: 4,
      day: "2026-12-19",
    });
    expect(mealEntry(rows, "c", new Date(2026, 11, 20))).toEqual({
      kind: "new",
      slot: 1,
      day: "2026-12-20",
    });
  });
  it("resumes an unfinished meal without another slot", () => {
    const pending = { ...row("2026-12-19", 4), completedAt: null, stepIndex: 5 };
    expect(mealEntry([row("2026-12-19"), pending], "c", NOW)).toEqual({
      kind: "resume",
      session: pending,
    });
  });
  it("counts different days played, not completions or meals", () => {
    const rows = [
      row("2026-12-16"),
      row("2026-12-17"),
      row("2026-12-18"),
      { ...row("2026-12-19"), completedAt: null },
    ];
    expect(mealPlayDay(rows.slice(0, 3), "c")).toBe(3);
    expect(mealPlayDay([...rows, row("2026-12-19", 2)], "c")).toBe(4);
  });
  it("completes once and earns one star per canonical slot", () => {
    const pending = { ...row("2026-12-19"), completedAt: null };
    const completed = finishMeal(pending, 100);
    expect(completed.completedAt).toBe(new Date(100).toISOString());
    expect(finishMeal(completed, 200)).toBe(completed);
    expect(mealStars([completed, completed, pending], "c")).toBe(1);
  });
  it("earns a mango tree for each seven stars", () => {
    expect([6, 7, 13, 14].map(mealTrees)).toEqual([0, 1, 1, 2]);
  });
  it("needs three water taps and accepts the right hand only", () => {
    expect([0, 1, 2, 3].map(washTap)).toEqual([1, 2, 3, 3]);
    expect(rightHand("left")).toBe(false);
    expect(rightHand("right")).toBe(true);
  });
  it("requires a full two second hold", () => {
    expect(heldLongEnough(100, 2099)).toBe(false);
    expect(heldLongEnough(100, 2100)).toBe(true);
  });
  it("selects story, opening line or silence by stage", () => {
    expect([1, 2, 3].map((s) => restVoice(s, "story", "opening"))).toEqual([
      "story",
      "opening",
      undefined,
    ]);
  });
});
describe("meal content and daily lesson separation", () => {
  it("validates content and age-specific after eating duas", () => {
    expect(lessonErrors).toEqual([]);
    const meal = getLesson("meal-time");
    expect(meal?.verified).toBe(false);
    expect(meal?.meal_content?.story_verified).toBe(false);
    const small = meal?.steps.filter((s) => s.type === "dua" && s.age_bands?.includes("1-3"));
    const older = meal?.steps.filter((s) => s.type === "dua" && s.age_bands?.includes("4-5"));
    expect(small).toHaveLength(1);
    expect(older).toHaveLength(1);
    expect(small?.[0]).toMatchObject({ pronunciation_bn: "আলহামদুলিল্লাহ", verified: false });
    expect(older?.[0]).toMatchObject({
      arabic:
        "الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ",
      verified: false,
    });
  });
  it("does not consume or become today’s lesson", () => {
    const result = pickTodaysLesson(
      allLessons,
      ["sample", "bismillah-plate"],
      "4-5",
      [{ lessonId: "meal-time", completedAt: NOW.toISOString() }],
      NOW,
    );
    expect(result).toMatchObject({ kind: "lesson", lesson: { id: "hello-salam" } });
  });
});

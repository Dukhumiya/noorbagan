import { describe, expect, it } from "vitest";

import games from "@/content/games.json";
import { allLessons, lessonErrors } from "@/features/lessons/lesson-library";
import { lessonSchema, type LessonStep } from "@/features/lessons/lesson-schema";
import { needsAction } from "@/features/lessons/step-rules";
import { pickTodaysLesson } from "@/features/lessons/today";

const GAMES = [
  "harakat",
  "joining",
  "sukun-shadda",
  "first-words",
  "makhraj",
  "quran-words",
  "arabic-numbers",
];
const lessons = allLessons.filter((lesson) => GAMES.includes(lesson.game));
const steps = lessons.flatMap((lesson) => lesson.steps);

/** Every recording a step names. */
function voicesOf(step: LessonStep): string[] {
  const own = "voice" in step && step.voice !== undefined ? [step.voice] : [];
  return step.type === "tap_sequence" ? [...own, ...step.items.map((item) => item.voice)] : own;
}

describe("Arabic and Quran reading lessons", () => {
  it("all lesson files fit the lesson format", () => {
    expect(lessonErrors).toEqual([]);
  });

  it("has the 14 lessons with unique ids and day orders, in active games", () => {
    expect(lessons).toHaveLength(14);
    expect(new Set(allLessons.map((lesson) => lesson.id)).size).toBe(allLessons.length);
    expect(new Set(lessons.map((lesson) => lesson.day_order)).size).toBe(14);
    expect(lessons.map((lesson) => lesson.day_order).sort((a, b) => a - b)).toEqual(
      Array.from({ length: 14 }, (_, index) => 101 + index),
    );
    for (const game of GAMES) {
      expect(games.active_games).toContain(game);
      expect((games.titles as Record<string, string>)[game]).toBeTruthy();
    }
  });

  it("ends each lesson with its only reward, never a masjid piece, and nothing is verified", () => {
    for (const lesson of lessons) {
      const rewards = lesson.steps.filter((step) => step.type === "reward");
      expect(rewards).toHaveLength(1);
      const last = lesson.steps.at(-1);
      expect(last?.type).toBe("reward");
      if (last?.type === "reward") {
        expect(last.garden_item).not.toBe("masjid_piece");
        expect(last.stars).toBe(3);
      }
      expect(lesson.verified).toBe(false);
      expect(lesson.mode).toBe("daily");
      expect(lesson.steps[0]?.type).toBe("intro");
    }
    const cards = steps.filter((step) => step.type === "glyph_card");
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) expect(card.verified).toBe(false);
  });

  it("every choose answer is one of its options, at most three", () => {
    for (const step of steps) {
      if (step.type !== "choose") continue;
      expect(step.options.length).toBeLessThanOrEqual(3);
      expect(step.options.map((option) => option.id)).toContain(step.answer);
    }
  });

  it("a choose step with a glyph option has a glyph on every option", () => {
    for (const step of steps) {
      if (step.type !== "choose") continue;
      if (step.options.some((option) => option.glyph !== undefined))
        expect(step.options.every((option) => option.glyph !== undefined)).toBe(true);
    }
  });

  it("voice ids are unique and sit under arabic-prep/<lesson-id>/", () => {
    const voices = lessons.flatMap((lesson) =>
      lesson.steps.flatMap((step) => {
        const ids = voicesOf(step);
        for (const id of ids) expect(id.startsWith(`arabic-prep/${lesson.id}/`)).toBe(true);
        return ids;
      }),
    );
    expect(new Set(voices).size).toBe(voices.length);
  });

  it("uses Arabic-Indic digits, never the Persian or Urdu forms", () => {
    expect(JSON.stringify(lessons)).not.toMatch(/[\u06F0-\u06F9]/);
  });

  it("a glyph card needs no action, and the new lessons come after the earlier ones", () => {
    const card = steps.find((step) => step.type === "glyph_card");
    expect(card && needsAction(card)).toBe(false);
    expect(pickTodaysLesson(allLessons, games.active_games, "6-8", [], new Date())).toMatchObject({
      lesson: { day_order: 1 },
    });
  });

  it("accepts glyph options and a prompt glyph, and still refuses a missing answer", () => {
    const base = {
      id: "a",
      game: "g",
      title_bn: "ক",
      age_bands: ["4-5"],
      day_order: 1,
      verified: false,
      steps: [
        {
          type: "choose",
          prompt_bn: "কোনটি?",
          prompt_glyph: "ب",
          hint_bn: "ভাবো",
          options: [
            { id: "first", label_bn: "প্রথমটি", glyph: "ب" },
            { id: "second", label_bn: "দ্বিতীয়টি", glyph: "ت" },
          ],
          answer: "first",
        },
        { type: "reward", stars: 3, garden_item: "lantern" },
      ],
    };
    expect(lessonSchema.safeParse(base).success).toBe(true);
    const [choose, reward] = base.steps;
    expect(
      lessonSchema.safeParse({ ...base, steps: [{ ...choose, answer: "third" }, reward] }).success,
    ).toBe(false);
  });
});

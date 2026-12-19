import { describe, expect, it } from "vitest";

import { toBanglaDigits } from "@/lib/bangla";
import { formatGateQuestion, isGateAnswerCorrect, makeGateQuestion } from "@/lib/parent-gate";

describe("parent gate", () => {
  it("shows the question in Bangla digits", () => {
    expect(formatGateQuestion({ a: 7, b: 8 })).toBe("৭ × ৮ = ?");
  });

  it("opens only for the right product", () => {
    expect(isGateAnswerCorrect({ a: 7, b: 8 }, "56")).toBe(true);
    expect(isGateAnswerCorrect({ a: 7, b: 8 }, "54")).toBe(false);
    expect(isGateAnswerCorrect({ a: 7, b: 8 }, "")).toBe(false);
  });

  it("asks with factors from 2 to 9", () => {
    expect(makeGateQuestion(() => 0)).toEqual({ a: 2, b: 2 });
    expect(makeGateQuestion(() => 0.9999)).toEqual({ a: 9, b: 9 });
  });

  it("converts digits to Bangla numerals", () => {
    expect(toBanglaDigits(1234567890)).toBe("১২৩৪৫৬৭৮৯০");
  });
});

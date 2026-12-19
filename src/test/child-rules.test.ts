import { describe, expect, it } from "vitest";

import {
  AGE_BANDS,
  canAddChild,
  cleanNickname,
  isNicknameValid,
  limitNickname,
  nicknameLength,
} from "@/lib/family/child-rules";

describe("child profiles", () => {
  it("allows at most 5 children", () => {
    expect(canAddChild(0)).toBe(true);
    expect(canAddChild(4)).toBe(true);
    expect(canAddChild(5)).toBe(false);
  });

  it("keeps nicknames between 1 and 20 characters", () => {
    expect(isNicknameValid("   ")).toBe(false);
    expect(isNicknameValid("আয়েশা")).toBe(true);
    expect(isNicknameValid("a".repeat(20))).toBe(true);
    expect(isNicknameValid("a".repeat(21))).toBe(false);
    expect(nicknameLength(limitNickname("ক".repeat(30)))).toBe(20);
  });

  it("tidies spaces in a nickname", () => {
    expect(cleanNickname("  ছোট   পাখি ")).toBe("ছোট পাখি");
  });

  it("offers the four age bands", () => {
    expect(AGE_BANDS).toEqual(["1-3", "4-5", "6-8", "9-12"]);
  });
});

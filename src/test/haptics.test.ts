import { describe, expect, it, vi } from "vitest";

import { CORRECT_TAP_MS, tapCorrect } from "@/lib/haptics";

describe("touch feel on correct taps", () => {
  it("asks for one short, light vibration", () => {
    const vibrate = vi.fn(() => true);
    expect(tapCorrect({ vibrate })).toBe(true);
    expect(vibrate).toHaveBeenCalledExactlyOnceWith(CORRECT_TAP_MS);
    expect(CORRECT_TAP_MS).toBeLessThanOrEqual(20);
  });

  it("does nothing on phones without vibration", () => {
    expect(tapCorrect({})).toBe(false);
    expect(tapCorrect(undefined)).toBe(false);
  });

  it("never throws when the phone refuses", () => {
    const vibrate = vi.fn(() => {
      throw new Error("blocked");
    });
    expect(tapCorrect({ vibrate })).toBe(false);
  });
});

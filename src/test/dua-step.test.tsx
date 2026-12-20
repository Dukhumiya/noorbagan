import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { StepOf } from "@/features/lessons/lesson-schema";
import { DuaStep } from "@/features/lessons/steps/steps";
import { commonLine, openingPhrase } from "@/lib/audio/feedback";

const audio = vi.hoisted(() => ({
  playVoice: vi.fn(async () => "played"),
  unlock: vi.fn(),
  stopVoice: vi.fn(),
}));
vi.mock("@/lib/audio/audio-manager", () => ({ audioManager: audio }));

const step: StepOf<"dua"> = {
  type: "dua",
  arabic: "الْحَمْدُ لِلَّهِ",
  pronunciation_bn: "আলহামদুলিল্লাহ",
  meaning_bn: "সব প্রশংসা আল্লাহর।",
  voice: "bismillah-plate/alhamdulillah",
  verified: false,
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("the dua step", () => {
  it("plays the dua once when the child presses একসাথে বলি", async () => {
    const ready = vi.fn();
    render(<DuaStep step={step} onReady={ready} />);
    fireEvent.click(screen.getByRole("button", { name: "একসাথে বলি" }));
    await waitFor(() => expect(ready).toHaveBeenCalledTimes(1));
    expect(audio.playVoice).toHaveBeenCalledTimes(1);
    expect(audio.playVoice).toHaveBeenCalledWith("/audio/voice/bismillah-plate/alhamdulillah.mp3");
  });
});

describe("the meal reward line", () => {
  it("does not say আলহামদুলিল্লাহ again right after the dua", () => {
    const line = commonLine("common/meal-reward");
    expect(line.text).not.toBe("");
    expect(openingPhrase(line.text)).not.toBe("আলহামদুলিল্লাহ");
    expect(line.text).not.toContain("আলহামদুলিল্লাহ");
  });
});

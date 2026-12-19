import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RestStep } from "@/features/lessons/steps/MealSteps";
import type { StepOf } from "@/features/lessons/lesson-schema";
const audio = vi.hoisted(() => ({
  stopAll: vi.fn(),
  playVoice: vi.fn(async () => {}),
  unlock: vi.fn(),
}));
vi.mock("@/lib/audio/audio-manager", () => ({ audioManager: audio }));
const step: StepOf<"rest"> = {
  type: "rest",
  prompt_bn: "এখন ফোন রাখি, খাবার খাই",
  parent_label_bn: "অভিভাবক: খাওয়া শেষ? ২ সেকেন্ড ধরে রাখুন",
  story_voice: "bismillah-plate/story",
  opening_voice: "bismillah-plate/rest-opening",
};
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});
describe("rest behaviour", () => {
  it("plays the story once even when setup is repeated, and marks it before playback", async () => {
    const mark = vi.fn(async () => {});
    render(
      <StrictMode>
        <RestStep
          step={step}
          stage={1}
          audioStarted={false}
          onAudioStarted={mark}
          onEnd={() => {}}
        />
      </StrictMode>,
    );
    await waitFor(() => expect(audio.playVoice).toHaveBeenCalledTimes(1));
    expect(mark).toHaveBeenCalledTimes(1);
    expect(audio.playVoice).toHaveBeenCalledWith("/audio/voice/bismillah-plate/story.mp3");
  });
  it("does not replay a story on resumed rest", async () => {
    render(
      <RestStep
        step={step}
        stage={1}
        audioStarted={true}
        onAudioStarted={async () => {}}
        onEnd={() => {}}
      />,
    );
    await act(async () => {});
    expect(audio.playVoice).not.toHaveBeenCalled();
  });
  it("plays only the opening voice in stage 2 and nothing in stage 3", async () => {
    const view = render(
      <RestStep
        step={step}
        stage={2}
        audioStarted={false}
        onAudioStarted={async () => {}}
        onEnd={() => {}}
      />,
    );
    await waitFor(() =>
      expect(audio.playVoice).toHaveBeenCalledWith("/audio/voice/bismillah-plate/rest-opening.mp3"),
    );
    view.unmount();
    audio.playVoice.mockClear();
    render(
      <RestStep
        step={step}
        stage={3}
        audioStarted={false}
        onAudioStarted={async () => {}}
        onEnd={() => {}}
      />,
    );
    await act(async () => {});
    expect(audio.playVoice).not.toHaveBeenCalled();
  });
  it("cancels a hold on leaving and exits only after a full two seconds", async () => {
    vi.useFakeTimers();
    const end = vi.fn();
    render(
      <RestStep
        step={step}
        stage={3}
        audioStarted={true}
        onAudioStarted={async () => {}}
        onEnd={end}
      />,
    );
    const button = screen.getByRole("button", { name: step.parent_label_bn });
    fireEvent.pointerDown(button, { isPrimary: true, button: 0 });
    expect(button).toHaveAttribute("data-holding", "true");
    fireEvent.pointerLeave(button);
    expect(button).toHaveAttribute("data-holding", "false");
    act(() => vi.advanceTimersByTime(2100));
    expect(end).not.toHaveBeenCalled();
    fireEvent.pointerDown(button, { isPrimary: true, button: 0 });
    act(() => vi.advanceTimersByTime(1999));
    expect(end).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(end).toHaveBeenCalledTimes(1);
  });
  it("resets an early release so the next hold must last a fresh two seconds", () => {
    vi.useFakeTimers();
    const end = vi.fn();
    render(<RestStep step={step} stage={3} audioStarted={true} onAudioStarted={async () => {}} onEnd={end} />);
    const button = screen.getByRole("button", { name: step.parent_label_bn });
    fireEvent.pointerDown(button, { isPrimary: true, button: 0 });
    act(() => vi.advanceTimersByTime(1000));
    fireEvent.pointerUp(button);
    expect(button).toHaveAttribute("data-holding", "false");
    act(() => vi.advanceTimersByTime(2000));
    expect(end).not.toHaveBeenCalled();
    fireEvent.pointerDown(button, { isPrimary: true, button: 0 });
    act(() => vi.advanceTimersByTime(1999));
    expect(end).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(end).toHaveBeenCalledTimes(1);
    expect(audio.playVoice).not.toHaveBeenCalled();
  });
});

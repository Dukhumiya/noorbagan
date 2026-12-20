import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { localDay } from "@/features/lessons/today";
import type { UsageRow } from "@/lib/healthy-use/rules";
const mock = vi.hoisted(() => ({
  rows: [] as UsageRow[],
  settings: { stage: 1, dailyLimitMinutes: 20, salahPause: false, district: "Dhaka" },
  prayer: undefined as string | undefined,
}));
vi.mock("@/lib/family/active-child", () => ({ getActiveChildId: () => "c" }));
vi.mock("@/lib/family/meal-settings", () => ({
  defaultSetting: mock.settings,
  readMealSetting: async () => mock.settings,
  subscribeSettings: () => () => {},
}));
vi.mock("@/lib/progress/usage-store", () => ({
  getUsage: async () => mock.rows,
  subscribeUsage: () => () => {},
  addUsage: async (childId: string, day: string, seconds: number) => {
    const row = mock.rows.find((r) => r.childId === childId && r.localDay === day);
    if (row) row.activeSeconds += seconds;
    else
      mock.rows.push({
        key: `${childId}:${day}:d`,
        childId,
        localDay: day,
        deviceId: "d",
        activeSeconds: seconds,
        extensionMinutes: 0,
        synced: false,
        updatedAt: 1,
      });
  },
}));
vi.mock("@/lib/healthy-use/prayers", () => ({ activePrayer: () => mock.prayer }));
beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 19, 10));
  mock.rows = [];
  mock.prayer = undefined;
});
afterEach(() => vi.useRealTimers());
const used = (seconds: number): UsageRow => ({
  key: "c:2026-12-19:d",
  childId: "c",
  localDay: localDay(new Date()),
  deviceId: "d",
  activeSeconds: seconds,
  extensionMinutes: 0,
  synced: false,
  updatedAt: 1,
});
describe("shared activity admission", () => {
  it("blocks direct URLs instead of granting running-lesson protection", async () => {
    const m = await import("@/lib/healthy-use/coordinator");
    mock.rows = [used(1200)];
    await m.admitActivity("/lesson/a");
    expect(m.healthStore.getState().block).toBe("break");
  });
  it("blocks a lesson opened from the open list once the daily screen time is used up", async () => {
    const m = await import("@/lib/healthy-use/coordinator");
    // Admitted while time is left, whichever lesson it is.
    await m.admitActivity("/lesson/any-open-lesson");
    expect(m.healthStore.getState().block).toBeNull();
    await m.endActivity();
    // The limit is reached: the next lesson, though open by the lesson rules, is not admitted.
    mock.rows = [used(1200)];
    await m.admitActivity("/lesson/another-open-lesson");
    expect(m.healthStore.getState().block).toBe("break");
    mock.rows = [used(5000)];
    await m.loadHealth();
    expect(m.healthStore.getState().block).toBe("break");
  });
  it("defers both conditions until an admitted lesson finishes", async () => {
    const m = await import("@/lib/healthy-use/coordinator");
    await m.admitActivity("/lesson/a");
    mock.rows = [used(1200)];
    mock.prayer = "asr";
    await m.loadHealth();
    expect(m.healthStore.getState().block).toBeNull();
    expect(await m.endActivity()).toBe("prayer");
    mock.prayer = undefined;
    await m.loadHealth();
    expect(m.healthStore.getState().block).toBe("break");
  });
  it("does not show a stale prayer window after the lesson finishes", async () => {
    const m = await import("@/lib/healthy-use/coordinator");
    await m.admitActivity("/lesson/a");
    mock.prayer = "asr";
    await m.loadHealth();
    mock.prayer = undefined;
    expect(await m.endActivity()).toBeNull();
  });
  it("leaving a lesson removes its interruption protection", async () => {
    const m = await import("@/lib/healthy-use/coordinator");
    await m.admitActivity("/lesson/a");
    mock.rows = [used(1200)];
    m.setChildPath("/home");
    await m.loadHealth();
    expect(m.healthStore.getState().block).toBe("break");
  });
  it("meal rest is excluded while an admitted meal remains protected", async () => {
    const m = await import("@/lib/healthy-use/coordinator");
    await m.admitActivity("/meal");
    m.setMealRest(true);
    await vi.advanceTimersByTimeAsync(180000);
    await m.checkpoint();
    expect(mock.rows).toEqual([]);
    mock.prayer = "asr";
    await m.loadHealth();
    expect(m.healthStore.getState().block).toBeNull();
    expect(await m.endActivity()).toBe("prayer");
  });
});

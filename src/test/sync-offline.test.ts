import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  hang: true,
  getSession: vi.fn(),
  upsert: vi.fn(async () => ({ error: null })),
}));
vi.mock("@/lib/local-db", () => ({
  getAllRows: vi.fn(async (name: string) =>
    name === "progress"
      ? [
          {
            key: "c:l",
            childId: "c",
            lessonId: "l",
            completedAt: "2026-12-20T00:00:00.000Z",
            stars: 3,
            missionConfirmed: false,
            waterSaved: false,
            synced: false,
            updatedAt: 1,
          },
        ]
      : [],
  ),
  getRow: vi.fn(async () => undefined),
  putRows: vi.fn(async () => {}),
}));
vi.mock("@/lib/family/family-store", () => ({
  loadFamily: async () => {},
  familyStore: { getState: () => ({ children: [{ id: "c" }] }) },
  syncLessonPicks: async () => true,
}));
vi.mock("@/lib/family/meal-settings", () => ({ syncMealSetting: async () => true }));
vi.mock("@/lib/progress/meal-store", () => ({ syncMeals: async () => true }));
vi.mock("@/lib/progress/usage-store", () => ({ syncUsage: async () => true }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getSession: mocks.getSession },
    from: () => ({ upsert: mocks.upsert }),
  },
}));

import { pendingSyncCount, SYNC_TIMEOUT_MS, syncProgressNow } from "@/lib/progress/progress-store";

afterEach(() => vi.useRealTimers());

describe("sync on a signal with no real internet", () => {
  it("gives up on a hung request, returns false and tries again by itself later", async () => {
    vi.useFakeTimers();
    mocks.getSession.mockImplementation(() =>
      mocks.hang
        ? new Promise(() => {})
        : Promise.resolve({ data: { session: { user: { id: "p" } } } }),
    );

    const first = syncProgressNow();
    await vi.advanceTimersByTimeAsync(SYNC_TIMEOUT_MS);
    expect(await first).toBe(false);
    expect(mocks.getSession).toHaveBeenCalledTimes(1);
    expect(mocks.upsert).not.toHaveBeenCalled();

    // The hang no longer holds the sync shut: the planned retry runs and sends the row.
    mocks.hang = false;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(mocks.getSession).toHaveBeenCalledTimes(2);
    expect(mocks.upsert).toHaveBeenCalledTimes(1);
  });

  it("counts what still waits on the device", async () => {
    expect(await pendingSyncCount()).toBe(1);
  });
});

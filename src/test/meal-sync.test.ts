import { describe, it, expect, vi, beforeEach } from "vitest";
import type { MealSession } from "@/lib/progress/meal-rules";
const mocks = vi.hoisted(() => ({
  rows: [] as MealSession[],
  remote: [] as {
    child_id: string;
    local_day: string;
    daily_slot: number;
    started_at: string;
    completed_at: string | null;
  }[],
  calls: [] as { name: string; rows: unknown }[],
  fail: false,
  settings: 0,
}));
vi.mock("@/lib/local-db", () => ({
  getAllRows: vi.fn(async (name: string) => (name === "meals" ? mocks.rows : [])),
  getRow: vi.fn(async (_name: string, key: string) => mocks.rows.find((r) => r.key === key)),
  putRows: vi.fn(async (_name: string, rows: MealSession[]) => {
    for (const row of rows) {
      const i = mocks.rows.findIndex((r) => r.key === row.key);
      if (i < 0) mocks.rows.push(row);
      else mocks.rows[i] = row;
    }
  }),
}));
vi.mock("@/lib/family/family-store", () => ({
  loadFamily: async () => {},
  familyStore: { getState: () => ({ children: [{ id: "c" }] }) },
}));
vi.mock("@/lib/family/meal-settings", () => ({
  syncMealSetting: async () => {
    mocks.settings++;
    return true;
  },
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: { user: { id: "p" } } } }) },
    from: (name: string) => ({
      select: async () => ({ data: mocks.remote, error: null }),
      upsert: (rows: unknown) => {
        mocks.calls.push({ name, rows });
        return {
          select: async () => ({
            data: mocks.rows.map((r) => ({
              id: "canonical",
              child_id: r.childId,
              local_day: r.localDay,
              daily_slot: r.dailySlot,
              completed_at: r.completedAt ?? mocks.remote[0]?.completed_at ?? null,
            })),
            error: mocks.fail ? { message: "failed" } : null,
          }),
        };
      },
    }),
  },
}));
import { syncMeals } from "@/lib/progress/meal-store";
import { syncProgressNow } from "@/lib/progress/progress-store";
const meal: MealSession = {
  key: "c:2026-12-19:1",
  id: "local",
  childId: "c",
  localDay: "2026-12-19",
  dailySlot: 1,
  startedAt: "2026-12-19T09:00:00Z",
  completedAt: null,
  stepIndex: 5,
  restAudioStarted: true,
  synced: false,
  updatedAt: 1,
};
beforeEach(() => {
  mocks.rows = [{ ...meal }];
  mocks.calls = [];
  mocks.remote = [];
  mocks.fail = false;
});
describe("meal batch sync", () => {
  it("keeps a canonical completion rather than uploading null from another device", async () => {
    mocks.remote = [
      {
        child_id: "c",
        local_day: "2026-12-19",
        daily_slot: 1,
        started_at: meal.startedAt,
        completed_at: "2026-12-19T10:00:00Z",
      },
    ];
    await syncMeals(new Set(["c"]));
    expect(mocks.calls[0]?.rows).toEqual([
      expect.objectContaining({ completed_at: "2026-12-19T10:00:00Z" }),
    ]);
    expect(mocks.rows[0]?.synced).toBe(true);
    expect(mocks.rows[0]?.id).toBe("canonical");
  });
  it("leaves failed uploads unsynced", async () => {
    mocks.fail = true;
    expect(await syncMeals(new Set(["c"]))).toBe(false);
    expect(mocks.rows[0]?.synced).toBe(false);
  });
  it("never uploads another family’s child", async () => {
    await syncMeals(new Set(["other"]));
    expect(mocks.calls).toEqual([]);
  });
  it("shares the one-minute throttle with progress and settings", async () => {
    vi.useFakeTimers();
    window.localStorage.removeItem("nb:last-progress-sync");
    await syncProgressNow();
    const calls = mocks.calls.length;
    await syncProgressNow();
    expect(mocks.calls).toHaveLength(calls);
    vi.clearAllTimers();
    vi.useRealTimers();
  });
});

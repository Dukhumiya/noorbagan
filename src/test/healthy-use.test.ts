import { describe, expect, it } from "vitest";
import {
  DAILY_LIMITS,
  atDailyLimit,
  childBlock,
  countsTime,
  lastSevenDays,
  mergeUsage,
  splitUsage,
  usageKey,
  usageTotals,
  type UsageRow,
} from "@/lib/healthy-use/rules";
import {
  activePrayer,
  bangladeshDate,
  districts,
  prayerParameters,
  prayerTimes,
  PRAYER_NAMES,
  PRAYER_WINDOW_MS,
} from "@/lib/healthy-use/prayers";
import { Madhab } from "adhan";
import { weeklyMeals } from "@/lib/healthy-use/weekly";
import type { MealSession } from "@/lib/progress/meal-rules";
import { normalizeSetting } from "@/lib/family/meal-settings";
import { poseTargets } from "@/game/poses";
const now = new Date(2026, 11, 19, 12);
const row = (seconds: number, extra = 0, childId = "a", deviceId = "d"): UsageRow => ({
  key: usageKey(childId, "2026-12-19", deviceId),
  childId,
  deviceId,
  localDay: "2026-12-19",
  activeSeconds: seconds,
  extensionMinutes: extra,
  synced: false,
  updatedAt: 1,
});
describe("daily use rules", () => {
  it.each(DAILY_LIMITS)("blocks exactly at %i minutes", (limit) => {
    expect(atDailyLimit([row(limit * 60 - 1)], "a", now, limit)).toBe(false);
    expect(atDailyLimit([row(limit * 60)], "a", now, limit)).toBe(true);
  });
  it("extends only today by 10 minutes", () => {
    expect(atDailyLimit([row(1200, 10)], "a", now, 20)).toBe(false);
    expect(atDailyLimit([row(1800, 10)], "a", now, 20)).toBe(true);
    expect(usageTotals([row(1800, 10)], "a", "2026-12-20")).toEqual({ seconds: 0, extra: 0 });
  });
  it("keeps children independent", () =>
    expect(atDailyLimit([row(2000)], "b", now, 20)).toBe(false));
  it("adds devices but never duplicate or stale same-device uploads", () => {
    const a = row(600),
      b = row(300, 10, "a", "other");
    expect(usageTotals([a, row(200), b, a], "a", "2026-12-19")).toEqual({
      seconds: 900,
      extra: 10,
    });
    expect(mergeUsage(a, { ...row(200), synced: true }).synced).toBe(false);
  });
  it("splits at midnight without backfilling reversed time", () => {
    expect(
      splitUsage(
        new Date(2026, 11, 19, 23, 59, 50).getTime(),
        new Date(2026, 11, 20, 0, 0, 10).getTime(),
      ),
    ).toEqual([
      { day: "2026-12-19", seconds: 10 },
      { day: "2026-12-20", seconds: 10 },
    ]);
    expect(splitUsage(2000, 1000)).toEqual([]);
  });
  it("counts active child screens only and excludes hidden and meal rest", () => {
    for (const path of ["/home", "/lesson/hello-salam", "/meal"])
      expect(countsTime(path, true, false, false)).toBe(true);
    for (const path of ["/", "/parent", "/profiles"])
      expect(countsTime(path, true, false, false)).toBe(false);
    expect(countsTime("/meal", true, false, true)).toBe(false);
    expect(countsTime("/home", false, false, false)).toBe(false);
    expect(countsTime("/home", true, true, false)).toBe(false);
  });
  it("never cuts off running lessons, otherwise prayer precedes limit", () => {
    expect(childBlock(true, true, true)).toBeNull();
    expect(childBlock(true, false, true)).toBeNull();
    expect(childBlock(false, true, true)).toBeNull();
    expect(childBlock(true, true, false)).toBe("prayer");
    expect(childBlock(true, false, false)).toBe("break");
    expect(childBlock(false, false, false)).toBeNull();
  });
  it("provides an actual stretch pose", () =>
    expect(poseTargets("stretch", 0).armLRaise).toBeGreaterThan(2.5));
});
describe("on-device prayer rules", () => {
  it("uses Karachi and Hanafi Asr", () => {
    expect(prayerParameters().method).toBe("Karachi");
    expect(prayerParameters().madhab).toBe(Madhab.Hanafi);
  });
  it("contains all 64 districts and Dhaka", () => {
    expect(districts).toHaveLength(64);
    expect(new Set(districts.map((d) => d.name)).size).toBe(64);
    expect(districts.find((d) => d.name === "Dhaka")?.lat).toBeGreaterThan(23);
  });
  it.each(PRAYER_NAMES)("%s starts inclusively and ends after exactly 20 minutes", (name) => {
    const at = prayerTimes(now, "Dhaka")[name].getTime();
    expect(activePrayer(new Date(at - 1), "Dhaka", true)).toBeUndefined();
    expect(activePrayer(new Date(at), "Dhaka", true)).toBe(name);
    expect(activePrayer(new Date(at + PRAYER_WINDOW_MS - 1), "Dhaka", true)).toBe(name);
    expect(activePrayer(new Date(at + PRAYER_WINDOW_MS), "Dhaka", true)).toBeUndefined();
    expect(activePrayer(new Date(at), "Dhaka", false)).toBeUndefined();
  });
  it("does not pause at sunrise", () =>
    expect(activePrayer(prayerTimes(now, "Dhaka").sunrise, "Dhaka", true)).toBeUndefined());
  it("district selection changes the computed time", () =>
    expect(prayerTimes(now, "Sylhet").fajr.getTime()).not.toBe(
      prayerTimes(now, "Dhaka").fajr.getTime(),
    ));
  it("uses the Bangladesh date across UTC midnight", () =>
    expect(bangladeshDate(new Date("2026-12-18T20:00:00Z")).getDate()).toBe(19));
});
describe("rolling parent summary", () => {
  it("means today and six days before, not a calendar week", () =>
    expect(lastSevenDays(now)).toEqual([
      "2026-12-13",
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
    ]));
  it("zero days remain zero", () => expect(usageTotals([], "a", "2026-12-19").seconds).toBe(0));
  it("counts only completed meals for this child within seven days", () => {
    const meal = (key: string, childId: string, completedAt: string | null) =>
      ({ key, childId, completedAt }) as MealSession;
    expect(
      weeklyMeals(
        [
          meal("1", "a", "2026-12-19T10:00:00"),
          meal("2", "a", null),
          meal("3", "b", "2026-12-19T10:00:00"),
          meal("4", "a", "2026-12-12T10:00:00"),
        ],
        "a",
        lastSevenDays(now),
      ),
    ).toBe(1);
  });
  it("upgrades old meal-only cached settings without changing meal stage", () =>
    expect(normalizeSetting({ parentId: "p", stage: 3 })).toMatchObject({
      stage: 3,
      dailyLimitMinutes: 20,
      salahPause: true,
      district: "Dhaka",
    }));
});

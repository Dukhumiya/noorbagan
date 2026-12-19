import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from "adhan";
import districts from "@/content/districts.json";
export { districts };
export const PRAYER_NAMES = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;
export type PrayerName = (typeof PRAYER_NAMES)[number];
export const PRAYER_WINDOW_MS = 20 * 60 * 1000;
export function prayerParameters() {
  const params = CalculationMethod.Karachi();
  params.madhab = Madhab.Hanafi;
  return params;
}
export function bangladeshDate(now: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const value = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return new Date(value("year"), value("month") - 1, value("day"), 12);
}
let cached: { key: string; times: PrayerTimes } | undefined;
export function prayerTimes(now: Date, district: string): PrayerTimes {
  const d =
    districts.find((d) => d.name === district) ?? districts.find((d) => d.name === "Dhaka")!;
  const date = bangladeshDate(now);
  const key = `${d.name}:${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
  if (cached?.key === key) return cached.times;
  const times = new PrayerTimes(new Coordinates(d.lat, d.lng), date, prayerParameters());
  cached = { key, times };
  return times;
}
export function activePrayer(
  now: Date,
  district: string,
  enabled: boolean,
): PrayerName | undefined {
  if (!enabled) return undefined;
  const times = prayerTimes(now, district);
  return PRAYER_NAMES.find(
    (name) =>
      now.getTime() >= times[name].getTime() &&
      now.getTime() < times[name].getTime() + PRAYER_WINDOW_MS,
  );
}

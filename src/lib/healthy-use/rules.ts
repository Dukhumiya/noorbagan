import { localDay } from "@/features/lessons/today";
export const DAILY_LIMITS = [10, 15, 20, 30, 45] as const;
export interface UsageRow {
  key: string;
  childId: string;
  localDay: string;
  deviceId: string;
  activeSeconds: number;
  extensionMinutes: number;
  synced: boolean;
  updatedAt: number;
}
export const usageKey = (childId: string, day: string, deviceId: string) =>
  `${childId}:${day}:${deviceId}`;
/** Same-device totals are cumulative, not additive; different devices are additive. */
export function mergeUsage(a: UsageRow | undefined, b: UsageRow): UsageRow {
  if (!a) return b;
  const activeSeconds = Math.max(a.activeSeconds, b.activeSeconds);
  const extensionMinutes = Math.max(a.extensionMinutes, b.extensionMinutes);
  return {
    ...b,
    activeSeconds,
    extensionMinutes,
    synced:
      b.synced && activeSeconds === b.activeSeconds && extensionMinutes === b.extensionMinutes,
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  };
}
export function usageTotals(rows: readonly UsageRow[], childId: string, day: string) {
  const unique = new Map<string, UsageRow>();
  for (const r of rows)
    if (r.childId === childId && r.localDay === day)
      unique.set(r.key, mergeUsage(unique.get(r.key), r));
  return [...unique.values()].reduce(
    (t, r) => ({ seconds: t.seconds + r.activeSeconds, extra: t.extra + r.extensionMinutes }),
    { seconds: 0, extra: 0 },
  );
}
export function atDailyLimit(rows: readonly UsageRow[], childId: string, now: Date, limit: number) {
  const t = usageTotals(rows, childId, localDay(now));
  return t.seconds >= (limit + t.extra) * 60;
}
export type ChildBlock = "break" | "prayer" | null;
export function childBlock(limited: boolean, prayer: boolean, running: boolean): ChildBlock {
  return running ? null : prayer ? "prayer" : limited ? "break" : null;
}
export function countsTime(
  path: string,
  visible: boolean,
  blocked: boolean,
  rest: boolean,
): boolean {
  return (
    visible &&
    !blocked &&
    !rest &&
    (path === "/home" || path === "/meal" || path.startsWith("/lesson/"))
  );
}
export function lastSevenDays(now: Date): string[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - 6 + i);
    return localDay(d);
  });
}
/** Split elapsed foreground time at local midnight; never backfill a reversed clock. */
export function splitUsage(from: number, to: number): { day: string; seconds: number }[] {
  const out: { day: string; seconds: number }[] = [];
  while (from < to) {
    const d = new Date(from);
    const midnight = new Date(d);
    midnight.setHours(24, 0, 0, 0);
    const end = Math.min(to, midnight.getTime());
    out.push({ day: localDay(d), seconds: (end - from) / 1000 });
    from = end;
  }
  return out;
}

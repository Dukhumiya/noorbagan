import type { AgeBand } from "@/lib/family/child-rules";
import { localDay } from "@/features/lessons/today";

export interface MealSession {
  key: string;
  id: string;
  childId: string;
  localDay: string;
  dailySlot: number;
  startedAt: string;
  completedAt: string | null;
  stepIndex: number;
  restAudioStarted: boolean;
  synced: boolean;
  updatedAt: number;
}
export function mealEligible(age: AgeBand): boolean {
  return age === "1-3" || age === "4-5";
}
export function mealKey(childId: string, day: string, slot: number): string {
  return `${childId}:${day}:${slot}`;
}
export function mealEntry(
  rows: readonly MealSession[],
  childId: string,
  now: Date,
):
  | { kind: "resume"; session: MealSession }
  | { kind: "new"; slot: number; day: string }
  | { kind: "limit" } {
  const day = localDay(now);
  const own = rows.filter((r) => r.childId === childId);
  const pending = own
    .filter((r) => !r.completedAt)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
  if (pending) return { kind: "resume", session: pending };
  const occupied = new Set(own.filter((r) => r.localDay === day).map((r) => r.dailySlot));
  for (let slot = 1; slot <= 4; slot++) if (!occupied.has(slot)) return { kind: "new", slot, day };
  return { kind: "limit" };
}
export function mealPlayDay(rows: readonly MealSession[], childId: string): number {
  return new Set(rows.filter((r) => r.childId === childId).map((r) => r.localDay)).size;
}
export function mealStars(rows: readonly MealSession[], childId: string): number {
  return new Set(
    rows
      .filter((r) => r.childId === childId && r.completedAt)
      .map((r) => mealKey(r.childId, r.localDay, r.dailySlot)),
  ).size;
}
export function mealTrees(stars: number): number {
  return Math.floor(Math.max(0, stars) / 7);
}
export function finishMeal(row: MealSession, now: number): MealSession {
  return row.completedAt
    ? row
    : { ...row, completedAt: new Date(now).toISOString(), synced: false, updatedAt: now };
}
export function washTap(count: number): number {
  return Math.min(3, Math.max(0, count) + 1);
}
export function rightHand(id: string): boolean {
  return id === "right";
}
export function heldLongEnough(start: number, now: number): boolean {
  return now - start >= 2000;
}
export function restVoice(stage: number, story: string, opening: string): string | undefined {
  return stage === 1 ? story : stage === 2 ? opening : undefined;
}

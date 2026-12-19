import { localDay } from "@/features/lessons/today";
import type { MealSession } from "@/lib/progress/meal-rules";
export function weeklyMeals(
  meals: readonly MealSession[],
  childId: string,
  days: readonly string[],
): number {
  return new Set(
    meals
      .filter(
        (m) =>
          m.childId === childId &&
          m.completedAt &&
          days.includes(localDay(new Date(m.completedAt))),
      )
      .map((m) => m.key),
  ).size;
}

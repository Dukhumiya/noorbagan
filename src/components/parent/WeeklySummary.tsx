import { lastSevenDays, usageTotals, type UsageRow } from "@/lib/healthy-use/rules";
import type { MealSession } from "@/lib/progress/meal-rules";
import { toBanglaDigits } from "@/lib/bangla";
import { weeklyMeals } from "@/lib/healthy-use/weekly";
export function WeeklySummary({
  childId,
  usage,
  meals,
}: {
  childId: string;
  usage: readonly UsageRow[];
  meals: readonly MealSession[];
}) {
  const days = lastSevenDays(new Date());
  const values = days.map((day) => usageTotals(usage, childId, day).seconds / 60);
  const max = Math.max(1, ...values);
  const total = values.reduce((a, b) => a + b, 0);
  return (
    <section aria-label="গত ৭ দিনের অগ্রগতি" className="mt-4 rounded-2xl bg-card p-3">
      <p className="text-lg font-semibold">গত ৭ দিন · {toBanglaDigits(Math.round(total))} মিনিট</p>
      <ol className="mt-3 flex flex-col gap-2">
        {days.map((day, i) => (
          <li
            key={day}
            className="grid grid-cols-[4rem_minmax(0,1fr)_5rem] items-center gap-2 text-note"
          >
            <span>
              {new Date(`${day}T12:00:00`).toLocaleDateString("bn-BD", {
                day: "numeric",
                month: "short",
              })}
            </span>
            <div className="h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${((values[i] ?? 0) / max) * 100}%` }}
              />
            </div>
            <span className="text-right">{toBanglaDigits(Math.round(values[i] ?? 0))} মিনিট</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-note">
        বিসমিল্লাহ বলে খাবার: {toBanglaDigits(weeklyMeals(meals, childId, days))} বার
      </p>
    </section>
  );
}

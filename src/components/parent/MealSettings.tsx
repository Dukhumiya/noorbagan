import { useState } from "react";
import { getLesson } from "@/features/lessons/lesson-library";
import { saveMealStage, useMealSetting } from "@/lib/family/meal-settings";
import { useSession } from "@/lib/auth/use-session";

export function MealSettings() {
  const setting = useMealSetting();
  const { session } = useSession();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const content = getLesson("meal-time")?.meal_content;
  if (!content || !session) return null;
  return (
    <section className="rounded-3xl bg-card p-5 shadow-soft" aria-labelledby="meal-settings-title">
      <h2 id="meal-settings-title" className="text-2xl font-bold">
        {content.settings_title_bn}
      </h2>
      <fieldset className="mt-4 flex flex-col gap-3">
        <legend className="sr-only">{content.settings_title_bn}</legend>
        {content.stages.map((choice) => (
          <label
            key={choice.stage}
            className="touch-target grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl bg-secondary p-4"
          >
            <input
              type="radio"
              name="meal-stage"
              value={choice.stage}
              checked={(setting?.stage ?? 1) === choice.stage}
              disabled={saving}
              onChange={async () => {
                setSaving(true);
                setError(false);
                try {
                  if (!(await saveMealStage(choice.stage))) setError(true);
                } catch {
                  setError(true);
                } finally {
                  setSaving(false);
                }
              }}
              className="size-6 accent-primary"
            />
            <span className="min-w-0">
              <span className="block text-xl font-bold">{choice.label_bn}</span>
              <span className="block text-base">{choice.explanation_bn}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <p role="status" className="mt-3 text-base text-muted-foreground">
        {error
          ? "সেভ হয়নি। আবার চেষ্টা করুন।"
          : setting && !setting.synced
            ? "এই ফোনে সেভ হয়েছে। অনলাইনে sync হবে।"
            : ""}
      </p>
      <p className="mt-3 rounded-2xl bg-accent p-4 text-lg text-accent-foreground">
        {content.settings_tip_bn}
      </p>
    </section>
  );
}

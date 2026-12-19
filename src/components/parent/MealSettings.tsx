import { useState } from "react";
import { toast } from "sonner";

import { Card } from "@/components/ui/card";
import { getLesson } from "@/features/lessons/lesson-library";
import { saveMealStage, useMealSetting } from "@/lib/family/meal-settings";
import { useSession } from "@/lib/auth/use-session";

export function MealSettings() {
  const setting = useMealSetting();
  const { session } = useSession();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const content = getLesson("meal-time")?.meal_content;
  if (!content) return null;
  if (!session)
    return (
      <Card asChild className="p-5">
        <section aria-labelledby="meal-settings-title">
          <h2 id="meal-settings-title" className="text-title font-bold">
            {content.settings_title_bn}
          </h2>
          <p className="mt-2 rounded-2xl bg-muted px-4 py-3 text-note text-muted-foreground">
            Sign in করলে এখানে খাওয়ার সময়ের নিয়ম বেছে নেওয়া যাবে।
          </p>
        </section>
      </Card>
    );
  return (
    <Card asChild className="p-5">
    <section aria-labelledby="meal-settings-title">
      <h2 id="meal-settings-title" className="text-title font-bold">
        {content.settings_title_bn}
      </h2>
      <fieldset className="mt-4 flex flex-col gap-3">
        <legend className="sr-only">{content.settings_title_bn}</legend>
        {content.stages.map((choice) => (
          <label
            key={choice.stage}
            className="press touch-target grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl border-2 border-transparent bg-muted p-4 has-checked:border-primary has-checked:bg-accent/50"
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
                  if (await saveMealStage(choice.stage)) toast("সংরক্ষণ হয়েছে");
                  else setError(true);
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
              <span className="block text-note">{choice.explanation_bn}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <p role="status" className="mt-3 text-note text-muted-foreground">
        {error
          ? "সেভ হয়নি। আবার চেষ্টা করুন।"
          : setting && !setting.synced
            ? "এই ফোনে সেভ হয়েছে। অনলাইনে sync হবে।"
            : ""}
      </p>
      <p className="mt-3 rounded-2xl bg-accent/60 p-4 text-note text-accent-foreground">
        {content.settings_tip_bn}
      </p>
    </section>
    </Card>
  );
}

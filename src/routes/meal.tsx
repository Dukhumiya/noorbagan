import { admitActivity } from "@/lib/healthy-use/coordinator";
import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getLesson } from "@/features/lessons/lesson-library";
import { LessonPlayer } from "@/features/lessons/LessonPlayer";
import { getActiveChildId } from "@/lib/family/active-child";
import { familyStore, loadFamily } from "@/lib/family/family-store";
import { useMealSetting } from "@/lib/family/meal-settings";
import { completeMeal, getMeals, startMeal, updateMealStep } from "@/lib/progress/meal-store";
import { mealEligible, mealPlayDay, type MealSession } from "@/lib/progress/meal-rules";
import { FriendlyState } from "@/components/FriendlyState";
import { PhoneScreen } from "@/components/PhoneScreen";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/meal")({
  ssr: false,
  beforeLoad: async ({ preload }) => {
    const id = getActiveChildId();
    if (!id) throw redirect({ to: "/profiles" });
    await loadFamily();
    const child = familyStore.getState().children.find((c) => c.id === id);
    if (!child) throw redirect({ to: "/profiles" });
    if (!mealEligible(child.ageBand)) throw redirect({ to: "/home" });
    if (!preload) await admitActivity("/meal");
  },
  head: () => ({
    meta: [
      { title: "নূর বাগান — খাওয়ার সময়" },
      { name: "description", content: "খাওয়ার আগে ছোট্ট শেখা, তারপর শান্ত খাবারের সময়।" },
      { property: "og:title", content: "নূর বাগান — খাওয়ার সময়" },
      { property: "og:description", content: "খাওয়ার আগে ছোট্ট শেখা, তারপর শান্ত খাবারের সময়।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MealRoute,
});
function MealRoute() {
  const [session, setSession] = useState<MealSession>();
  const [day, setDay] = useState(1);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const setting = useMealSetting();
  const [stage, setStage] = useState<number>();
  const childId = getActiveChildId();
  const child = familyStore.getState().children.find((c) => c.id === childId);
  const source = getLesson("meal-time");
  useEffect(() => {
    let alive = true;
    if (childId)
      void startMeal(childId)
        .then(async (s) => {
          const rows = await getMeals();
          if (alive) {
            setSession(s);
            setDay(mealPlayDay(rows, childId));
            setLoaded(true);
          }
        })
        .catch(() => {
          if (alive) {
            setLoaded(true);
            setError(true);
          }
        });
    return () => {
      alive = false;
    };
  }, [childId]);
  useEffect(() => {
    void import("@/lib/family/meal-settings")
      .then((m) => m.readMealSetting())
      .then((s) => setStage(s?.stage ?? 1));
  }, []);
  if (!source || !child) return null;
  if (!loaded || stage === undefined)
    return (
      <PhoneScreen className="flex flex-col gap-5 bg-paper px-5 pt-[max(2rem,env(safe-area-inset-top))]">
        <p className="sr-only" role="status">
          একটু অপেক্ষা করি…
        </p>
        <Skeleton className="mx-auto h-10 w-56" />
        <Skeleton className="min-h-0 flex-1 rounded-[2rem]" />
        <Skeleton className="mb-8 h-20 w-full rounded-full" />
      </PhoneScreen>
    );
  if (!session)
    return (
      <PhoneScreen className="flex flex-col items-center justify-center bg-paper px-6">
        <FriendlyState
          tone="sun"
          title={error ? "আবার চেষ্টা করি" : (source.meal_content?.limit_bn ?? "")}
          className="gap-5 [&>p]:text-heading"
        >
          <Button asChild size="child" className="text-2xl">
            <Link to="/home">{source.meal_content?.back_bn}</Link>
          </Button>
        </FriendlyState>
      </PhoneScreen>
    );
  const lesson = {
    ...source,
    steps: source.steps.filter(
      (step) => step.type !== "dua" || !step.age_bands || step.age_bands.includes(child.ageBand),
    ),
  };
  return (
    <LessonPlayer
      lesson={lesson}
      childId={child.id}
      meal={{
        initialIndex: Math.min(session.stepIndex, lesson.steps.length - 1),
        stage: stage ?? setting?.stage ?? 1,
        playDay: day,
        audioStarted: session.restAudioStarted,
        onStep: async (index, audioStarted) => {
          await updateMealStep(session.key, index, audioStarted);
          if (audioStarted) setSession((s) => (s ? { ...s, restAudioStarted: true } : s));
        },
        onComplete: () => completeMeal(session.key),
      }}
    />
  );
}

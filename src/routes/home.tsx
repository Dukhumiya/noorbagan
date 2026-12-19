import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { Lock, RotateCcw, Sprout, X, Utensils } from "lucide-react";
import { useMemo, useState } from "react";

import { ChildAvatar } from "@/components/ChildAvatar";
import { PhoneScreen } from "@/components/PhoneScreen";
import { SceneHost } from "@/components/SceneHost";
import {
  ACTIVE_GAMES,
  allLessons,
  gardenItemOfLesson,
  getLesson,
} from "@/features/lessons/lesson-library";
import { PlateDrawing } from "@/features/lessons/scenes/MealSceneFlat";
import type { Lesson } from "@/features/lessons/lesson-schema";
import { pickTodaysLesson } from "@/features/lessons/today";
import { gardenPlacements } from "@/game/garden-items";
import { useTransientPose } from "@/game/use-transient-pose";
import { audioManager } from "@/lib/audio/audio-manager";
import { getActiveChildId } from "@/lib/family/active-child";
import { useFamily } from "@/lib/family/use-family";
import { useMeals } from "@/lib/progress/meal-store";
import { mealEntry, mealEligible, mealStars, mealTrees } from "@/lib/progress/meal-rules";
import { useProgress } from "@/lib/progress/use-progress";

export const Route = createFileRoute("/home")({
  // The garden is 3D, which only the browser can draw.
  ssr: false,
  // A child picks a profile before the garden opens.
  beforeLoad: () => {
    if (!getActiveChildId()) throw redirect({ to: "/profiles" });
  },
  head: () => ({
    meta: [
      { title: "নূর বাগান — বাগান" },
      { name: "description", content: "নূর বাগানের বাগান: আজকের পাঠ এখান থেকে শুরু হয়।" },
      { property: "og:title", content: "নূর বাগান — বাগান" },
      { property: "og:description", content: "নূর বাগানের বাগান: আজকের পাঠ এখান থেকে শুরু হয়।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChildHome,
});

function ChildHome() {
  const [noorPose, playNoor] = useTransientPose("idle");
  const [aminaPose, playAmina] = useTransientPose("idle");
  const [replayOpen, setReplayOpen] = useState(false);
  const { children } = useFamily();
  const activeChild = children.find((child) => child.id === getActiveChildId());
  const allRows = useProgress();
  const meals = useMeals();
  const mealContent = getLesson("meal-time")?.meal_content;
  const entry = activeChild && meals ? mealEntry(meals, activeChild.id, new Date()) : undefined;
  const treeCount = activeChild ? mealTrees(mealStars(meals ?? [], activeChild.id)) : 0;

  const rows = useMemo(
    () => (allRows ?? []).filter((row) => row.childId === activeChild?.id),
    [allRows, activeChild?.id],
  );
  const items = useMemo(() => {
    const ordinary = gardenPlacements(rows, gardenItemOfLesson);
    if (treeCount > 0)
      ordinary.push({
        lessonId: "meal-mango-grove",
        item: "mango_tree",
        x: 2.1,
        z: -2,
        golden: false,
      });
    return ordinary;
  }, [rows, treeCount]);
  // Until the saved progress has been read, no lesson is offered.
  const today =
    activeChild && allRows
      ? pickTodaysLesson(allLessons, ACTIVE_GAMES, activeChild.ageBand, rows, new Date())
      : undefined;
  const finishedLessons = rows
    .map((row) => getLesson(row.lessonId))
    .filter((lesson): lesson is Lesson => lesson !== undefined);

  const cardClass =
    "touch-target flex w-full items-center gap-4 rounded-[2rem] bg-card p-4 text-left text-card-foreground shadow-soft";
  const cardBody = (title: string, note: string) => (
    <>
      <span className="flex size-20 shrink-0 items-center justify-center rounded-3xl bg-accent text-accent-foreground">
        <Sprout className="size-10" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-3xl leading-tight font-bold">{title}</span>
        <span className="block min-h-7 text-xl text-muted-foreground">{note}</span>
      </span>
    </>
  );

  return (
    <PhoneScreen className="bg-sky">
      {treeCount > 0 && (
        <p
          className="absolute top-24 right-4 z-10 rounded-full bg-card/80 px-4 py-2 text-lg font-bold"
          data-testid="meal-trees"
        >
          {mealContent?.garden_count_bn} {new Intl.NumberFormat("bn").format(treeCount)}
        </p>
      )}
      <div
        className="absolute inset-0"
        data-testid="garden"
        data-noor-pose={noorPose}
        data-amina-pose={aminaPose}
      >
        <SceneHost
          view="home"
          noorPose={noorPose}
          aminaPose={aminaPose}
          items={items}
          onTapNoor={() => playNoor("wave")}
          onTapAmina={() => playAmina("wave")}
        />
      </div>

      <Link
        to="/profiles"
        aria-label={activeChild ? `${activeChild.nickname} — অন্য কেউ?` : "তুমি কে?"}
        className="touch-target absolute top-[max(1rem,env(safe-area-inset-top))] left-4 flex items-center gap-2 rounded-full bg-card/70 py-1 pr-4 pl-1"
      >
        <ChildAvatar color={activeChild?.color ?? "leaf"} className="size-14" />
        <span className="max-w-32 truncate text-xl font-bold">{activeChild?.nickname ?? ""}</span>
      </Link>

      <Link
        to="/parent"
        aria-label="অভিভাবক"
        className="touch-target absolute top-[max(1rem,env(safe-area-inset-top))] right-4 flex size-16 items-center justify-center rounded-full bg-card/60 text-muted-foreground"
      >
        <Lock className="size-6" aria-hidden="true" />
      </Link>

      <div className="absolute inset-x-0 bottom-0 flex flex-col items-end gap-3 px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {finishedLessons.length > 0 && (
          <button
            type="button"
            onClick={() => setReplayOpen(true)}
            className="touch-target flex items-center gap-2 rounded-full bg-card/85 px-5 text-xl font-bold text-card-foreground shadow-soft"
          >
            <RotateCcw className="size-6" aria-hidden="true" />
            আগের পাঠ
          </button>
        )}

        {activeChild &&
          mealEligible(activeChild.ageBand) &&
          (entry?.kind === "limit" ? (
            <div className={cardClass} data-testid="meal-entry">
              <Utensils className="size-12 shrink-0 text-primary" aria-hidden="true" />
              <span className="text-2xl font-bold">{mealContent?.limit_bn}</span>
            </div>
          ) : (
            <Link
              to="/meal"
              onClick={() => audioManager.unlock()}
              data-testid="meal-entry"
              className={`${cardClass} transition-transform active:scale-[0.98]`}
            >
              <span className="flex size-20 shrink-0 items-center justify-center rounded-full bg-accent">
                <svg viewBox="60 165 240 175" className="size-20" aria-hidden="true">
                  <PlateDrawing />
                </svg>
              </span>
              <span className="text-3xl font-bold">{mealContent?.entry_bn}</span>
            </Link>
          ))}
        {today?.kind === "lesson" ? (
          <Link
            to="/lesson/$lessonId"
            params={{ lessonId: today.lesson.id }}
            onClick={() => audioManager.unlock()}
            data-testid="today-card"
            className={`${cardClass} transition-transform active:scale-[0.98]`}
          >
            {cardBody("আজকের পাঠ", `আজ চলো আমরা ${today.lesson.title_bn}`)}
          </Link>
        ) : (
          <div data-testid="today-card" className={cardClass}>
            {today?.kind === "done"
              ? cardBody("আজকের পাঠ শেষ", "আবার কাল দেখা হবে, ইনশাআল্লাহ।")
              : cardBody("আজকের পাঠ", today?.kind === "none" ? "নতুন পাঠ শীঘ্রই আসছে" : "")}
          </div>
        )}
      </div>

      {replayOpen && (
        <div
          role="dialog"
          aria-labelledby="replay-title"
          className="absolute inset-0 z-20 flex flex-col gap-4 overflow-y-auto bg-background px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        >
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <h1 id="replay-title" className="min-w-0 text-4xl font-bold">
              আগের পাঠ
            </h1>
            <button
              type="button"
              aria-label="বন্ধ করি"
              onClick={() => setReplayOpen(false)}
              className="touch-target flex size-16 items-center justify-center rounded-full bg-secondary text-secondary-foreground"
            >
              <X className="size-7" aria-hidden="true" />
            </button>
          </div>
          <ul className="flex flex-col gap-3">
            {finishedLessons.map((lesson) => (
              <li key={lesson.id}>
                <Link
                  to="/lesson/$lessonId"
                  params={{ lessonId: lesson.id }}
                  onClick={() => audioManager.unlock()}
                  className="touch-target flex items-center gap-3 rounded-3xl bg-card p-4 text-2xl font-bold text-card-foreground shadow-soft"
                >
                  <RotateCcw className="size-7 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="min-w-0">{lesson.title_bn}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </PhoneScreen>
  );
}

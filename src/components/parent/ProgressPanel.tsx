import { WeeklySummary } from "./WeeklySummary";
import { useUsage } from "@/lib/progress/usage-store";
import { useMeals } from "@/lib/progress/meal-store";
import { Star } from "lucide-react";
import { toast } from "sonner";

import { ChildAvatar } from "@/components/ChildAvatar";
import { FriendlyState } from "@/components/FriendlyState";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getLesson, hasMission } from "@/features/lessons/lesson-library";
import { toBanglaDigits } from "@/lib/bangla";
import { useFamily } from "@/lib/family/use-family";
import { confirmMission } from "@/lib/progress/progress-store";
import { useProgress } from "@/lib/progress/use-progress";

/** Parent Area: each child's finished lessons, stars, and missions waiting to be confirmed. */
export function ProgressPanel() {
  const { children } = useFamily();
  const rows = useProgress();
  const usage = useUsage();
  const meals = useMeals();

  const pending = (rows ?? []).filter((row) => {
    const lesson = getLesson(row.lessonId);
    return (
      children.some((child) => child.id === row.childId) &&
      lesson !== undefined &&
      hasMission(lesson) &&
      !row.missionConfirmed
    );
  }).length;
  const anyFinished = (rows ?? []).some((row) =>
    children.some((child) => child.id === row.childId),
  );

  const confirm = async (childId: string, lessonId: string) => {
    await confirmMission(childId, lessonId);
    toast("Mission নিশ্চিত হয়েছে");
  };

  return (
    <Card asChild className="p-5">
      <section aria-labelledby="progress-heading">
      <h2 id="progress-heading" className="text-title font-bold">
        অগ্রগতি
      </h2>
      <p className="mt-1 text-note text-muted-foreground">
        শেষ করা পাঠ, তারা, এবং যে mission আপনার নিশ্চিত করা বাকি।
      </p>

      {children.length === 0 && (
        <FriendlyState
          className="mt-5"
          tone="sun"
          title="এখানে অগ্রগতি দেখা যাবে"
          note="শিশু যোগ করার পর তার শেষ করা পাঠ ও তারা এখানে আসবে।"
        />
      )}
      {children.length > 0 && rows === undefined && (
        <div className="mt-4 flex flex-col gap-3" data-testid="progress-loading">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      )}
      {children.length > 0 && anyFinished && pending === 0 && (
        <p
          className="mt-4 rounded-2xl bg-accent/60 px-4 py-3 text-note text-accent-foreground"
          data-testid="no-pending-missions"
        >
          নিশ্চিত করার মতো কোনো mission বাকি নেই। সব ঠিক আছে।
        </p>
      )}

      <ul className="mt-4 flex flex-col gap-4">
        {children.map((child) => {
          const finished = (rows ?? [])
            .filter((row) => row.childId === child.id)
            .sort((a, b) => a.completedAt.localeCompare(b.completedAt));
          return (
            <li key={child.id} className="rounded-2xl bg-muted p-3" data-testid={`progress-${child.nickname}`}>
              <div className="flex items-center gap-3">
                <ChildAvatar color={child.color} className="size-12" />
                <h3 className="min-w-0 truncate text-xl font-bold">{child.nickname}</h3>
              </div>

              {usage && meals ? <WeeklySummary childId={child.id} usage={usage} meals={meals} /> : <Skeleton className="mt-3 h-32 w-full" />}
              <p className="mt-3 text-note font-semibold">শেষ করা পাঠ: {toBanglaDigits(finished.length)}</p>
              {finished.length === 0 ? (
                <p className="mt-2 text-note text-muted-foreground">
                  এখনো কোনো পাঠ শেষ হয়নি। প্রথম পাঠের পর এখানে তারা দেখা যাবে।
                </p>
              ) : (
                <ul className="mt-2 flex flex-col gap-2">
                  {finished.map((row) => {
                    const lesson = getLesson(row.lessonId);
                    const mission = lesson ? hasMission(lesson) : false;
                    return (
                      <li key={row.key} className="rounded-2xl bg-card p-3">
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                          <span className="min-w-0 text-lg font-semibold">
                            {lesson?.title_bn ?? row.lessonId}
                          </span>
                          <span
                            className="flex shrink-0 gap-0.5 text-accent-foreground"
                            role="img"
                            aria-label={`${toBanglaDigits(row.stars)}টি তারা`}
                          >
                            {Array.from({ length: row.stars }, (_, index) => (
                              <Star
                                key={index}
                                className="size-5 fill-star text-star-edge"
                                aria-hidden="true"
                              />
                            ))}
                          </span>
                        </div>
                        {mission && row.missionConfirmed && (
                          <p className="mt-1 text-base text-muted-foreground">Mission নিশ্চিত হয়েছে</p>
                        )}
                        {mission && !row.missionConfirmed && (
                          <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                            <span className="min-w-0 text-base text-muted-foreground">
                              Mission বাকি: শিশু কাজটি সত্যি করেছে?
                            </span>
                            <Button
                              type="button"
                              size="parent"
                              onClick={() => void confirm(child.id, row.lessonId)}
                              className="touch-target shrink-0 px-5 text-lg"
                            >
                              নিশ্চিত করুন
                            </Button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      </section>
    </Card>
  );
}

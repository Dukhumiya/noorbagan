import { Star } from "lucide-react";

import { ChildAvatar } from "@/components/ChildAvatar";
import { getLesson, hasMission } from "@/features/lessons/lesson-library";
import { toBanglaDigits } from "@/lib/bangla";
import { useFamily } from "@/lib/family/use-family";
import { confirmMission } from "@/lib/progress/progress-store";
import { useProgress } from "@/lib/progress/use-progress";

/** Parent Area: each child's finished lessons, stars, and missions waiting to be confirmed. */
export function ProgressPanel() {
  const { children } = useFamily();
  const rows = useProgress();

  if (children.length === 0) return null;

  return (
    <section className="rounded-3xl bg-card p-5 shadow-soft" aria-labelledby="progress-heading">
      <h2 id="progress-heading" className="text-2xl font-bold">
        অগ্রগতি
      </h2>
      <p className="mt-1 text-base text-muted-foreground">
        শেষ করা পাঠ, তারা, এবং যে mission আপনার নিশ্চিত করা বাকি।
      </p>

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

              {finished.length === 0 ? (
                <p className="mt-2 text-base text-muted-foreground">এখনো কোনো পাঠ শেষ হয়নি।</p>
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
                              <Star key={index} className="size-5 fill-star" aria-hidden="true" />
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
                            <button
                              type="button"
                              onClick={() => void confirmMission(child.id, row.lessonId)}
                              className="touch-target shrink-0 rounded-full bg-primary px-5 text-lg font-bold text-primary-foreground"
                            >
                              নিশ্চিত করুন
                            </button>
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
  );
}

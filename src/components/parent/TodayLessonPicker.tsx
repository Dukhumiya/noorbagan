import { useState } from "react";

import { ChildAvatar } from "@/components/ChildAvatar";
import { FriendlyState } from "@/components/FriendlyState";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ACTIVE_GAMES, allLessons } from "@/features/lessons/lesson-library";
import { allGamesForChild, localDay, pickTodaysLesson } from "@/features/lessons/today";
import { setTodaysLesson } from "@/lib/family/family-store";
import { useFamily } from "@/lib/family/use-family";
import { useProgress } from "@/lib/progress/use-progress";
import { cn } from "@/lib/utils";

/**
 * Parent Area only: the parent may suggest one lesson for a child for today, a finished
 * one too. Child Home shows it first; every game stays open to the child.
 */
export function TodayLessonPicker() {
  const { children } = useFamily();
  const rows = useProgress();
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const child = children.find((entry) => entry.id === selectedId) ?? children[0];
  const now = new Date();
  const finished = (rows ?? []).filter((row) => row.childId === child?.id);
  const games = child ? allGamesForChild(allLessons, ACTIVE_GAMES, child.ageBand, finished) : [];
  const chosen = { lessonId: child?.todayLessonId, day: child?.todayLessonDay };
  const today = child
    ? pickTodaysLesson(allLessons, ACTIVE_GAMES, child.ageBand, finished, now, chosen)
    : undefined;
  // Only a choice that still holds today is shown as picked.
  const pickedId =
    today?.kind === "lesson" &&
    child?.todayLessonDay === localDay(now) &&
    today.lesson.id === child.todayLessonId
      ? today.lesson.id
      : undefined;

  const choose = async (lessonId: string | null) => {
    if (!child || saving) return;
    setSaving(true);
    setFailed(!(await setTodaysLesson(child.id, lessonId)));
    setSaving(false);
  };

  return (
    <Card asChild className="p-5">
      <section aria-labelledby="today-pick-heading">
        <h2 id="today-pick-heading" className="text-title font-bold">
          আজকের সুপারিশ
        </h2>
        <p className="mt-1 text-note text-muted-foreground">
          শিশু হোমে এটি আগে দেখবে, তবে সব খেলাই খোলা থাকে। সুপারিশটি শুধু আজকের জন্য।
        </p>
        <p className="mt-1 text-note text-muted-foreground">
          স্ক্রিন-সময়ের সীমা ও সালাতের বিরতি নিচের সুস্থ ব্যবহার অংশে ঠিক করুন।
        </p>

        {children.length === 0 && (
          <FriendlyState
            className="mt-5"
            tone="sun"
            title="এখানে পাঠ সুপারিশ করা যাবে"
            note="শিশু যোগ করার পর তার জন্য আজকের পাঠ সুপারিশ করতে পারবেন।"
          />
        )}

        {child && (
          <>
            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="শিশু">
              {children.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={entry.id === child.id}
                  onClick={() => setSelectedId(entry.id)}
                  className={cn(
                    "press touch-target flex max-w-full items-center gap-2 rounded-full border-2 py-1 pr-4 pl-1 text-lg font-bold",
                    entry.id === child.id ? "border-primary bg-accent" : "border-border bg-card",
                  )}
                >
                  <ChildAvatar color={entry.color} className="size-12" />
                  <span className="min-w-0 truncate">{entry.nickname}</span>
                </button>
              ))}
            </div>

            {rows === undefined ? (
              <Skeleton className="mt-4 h-24 w-full" />
            ) : (
              <div data-testid="today-pick-list">
                {games.length === 0 && (
                  <p className="mt-4 text-note text-muted-foreground">এখনো কোনো পাঠ নেই।</p>
                )}
                {games.map((entry) => (
                  <div key={entry.game} className="mt-4">
                    <h3 className="text-xl font-bold">
                      {entry.title}
                      {entry.audience !== "fits" && (
                        <span className="ml-2 text-base font-normal text-muted-foreground">
                          {entry.audience === "older" ? "(বড়দের জন্যও)" : "(ছোটদের জন্যও)"}
                        </span>
                      )}
                    </h3>
                    <ul className="mt-2 flex flex-col gap-2">
                      {entry.lessons.map(({ lesson, done }) => {
                        const picked = lesson.id === pickedId;
                        return (
                          <li
                            key={lesson.id}
                            data-testid={`pick-${lesson.id}`}
                            className={cn(
                              "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-muted p-3",
                              picked && "ring-3 ring-primary",
                            )}
                          >
                            <span className="min-w-0">
                              <span className="block text-lg font-semibold">{lesson.title_bn}</span>
                              <span className="block text-base text-muted-foreground">
                                {picked ? "আজকের সুপারিশ" : done ? "শেষ হয়েছে" : "বাকি"}
                              </span>
                            </span>
                            {picked ? (
                              <Button
                                type="button"
                                variant="soft"
                                size="parent"
                                disabled={saving}
                                onClick={() => void choose(null)}
                                className="touch-target shrink-0 px-5 text-lg"
                              >
                                বাদ দিন
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                size="parent"
                                disabled={saving}
                                onClick={() => void choose(lesson.id)}
                                className="touch-target shrink-0 px-5 text-lg"
                              >
                                {done ? "আবার খেলার জন্য বাছুন" : "আজকের জন্য বাছুন"}
                              </Button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
                <p role="status" className="mt-3 text-note">
                  {failed
                    ? "সেভ হয়নি। আবার চেষ্টা করুন।"
                    : pickedId && child.pickSynced === false
                      ? "এই ফোনে সেভ হয়েছে। অনলাইনে sync হবে।"
                      : ""}
                </p>
              </div>
            )}
          </>
        )}
      </section>
    </Card>
  );
}

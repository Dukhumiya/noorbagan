import { admitActivity } from "@/lib/healthy-use/coordinator";
import { createFileRoute, redirect } from "@tanstack/react-router";

import { ACTIVE_GAMES, allLessons, getLesson } from "@/features/lessons/lesson-library";
import { LessonPlayer } from "@/features/lessons/LessonPlayer";
import { canPlayLesson, pickTodaysLesson } from "@/features/lessons/today";
import { getActiveChildId } from "@/lib/family/active-child";
import { familyStore, loadFamily } from "@/lib/family/family-store";
import { getChildProgress } from "@/lib/progress/progress-store";

export const Route = createFileRoute("/lesson/$lessonId")({
  // Lessons use 3D and the phone's own saved progress, which only the browser has.
  ssr: false,
  // A child may open today's lesson or replay a finished one. Anything else goes back.
  beforeLoad: async ({ params, preload }) => {
    const childId = getActiveChildId();
    if (!childId) throw redirect({ to: "/profiles" });
    await loadFamily();
    const child = familyStore.getState().children.find((entry) => entry.id === childId);
    if (!child) throw redirect({ to: "/profiles" });

    const finished = await getChildProgress(childId).catch(() => []);
    const today = pickTodaysLesson(allLessons, ACTIVE_GAMES, child.ageBand, finished, new Date(), {
      lessonId: child.todayLessonId,
      day: child.todayLessonDay,
    });
    if (!getLesson(params.lessonId) || !canPlayLesson(params.lessonId, today, finished)) {
      throw redirect({ to: "/home" });
    }
    if (!preload) await admitActivity(`/lesson/${params.lessonId}`);
  },
  head: () => ({
    meta: [
      { title: "নূর বাগান — আজকের পাঠ" },
      { name: "description", content: "নূর বাগানের আজকের পাঠ, এক ধাপ এক ধাপ করে।" },
      { property: "og:title", content: "নূর বাগান — আজকের পাঠ" },
      { property: "og:description", content: "নূর বাগানের আজকের পাঠ, এক ধাপ এক ধাপ করে।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LessonRoute,
});

function LessonRoute() {
  const { lessonId } = Route.useParams();
  const lesson = getLesson(lessonId);
  const childId = getActiveChildId();
  if (!lesson || !childId) return null;
  return <LessonPlayer key={lesson.id} lesson={lesson} childId={childId} />;
}

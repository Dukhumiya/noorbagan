import { admitActivity } from "@/lib/healthy-use/coordinator";
import { createFileRoute, redirect } from "@tanstack/react-router";

import { ACTIVE_GAMES, allLessons, getLesson } from "@/features/lessons/lesson-library";
import { LessonPlayer } from "@/features/lessons/LessonPlayer";
import { canPlayLesson } from "@/features/lessons/today";
import { getActiveChildId } from "@/lib/family/active-child";
import { familyStore, loadFamily } from "@/lib/family/family-store";

export const Route = createFileRoute("/lesson/$lessonId")({
  // Lessons use 3D and the phone's own saved progress, which only the browser has.
  ssr: false,
  // Any daily lesson of an active game opens; a meal lesson or an unknown id goes back.
  // The screen-time break and the salah pause are checked before the player mounts.
  beforeLoad: async ({ params, preload }) => {
    const childId = getActiveChildId();
    if (!childId) throw redirect({ to: "/profiles" });
    await loadFamily();
    const child = familyStore.getState().children.find((entry) => entry.id === childId);
    if (!child) throw redirect({ to: "/profiles" });

    if (!canPlayLesson(params.lessonId, allLessons, ACTIVE_GAMES)) throw redirect({ to: "/home" });
    if (!preload) await admitActivity(`/lesson/${params.lessonId}`);
  },
  head: () => ({
    meta: [
      { title: "নূর বাগান — পাঠ" },
      { name: "description", content: "নূর বাগানের পাঠ, এক ধাপ এক ধাপ করে।" },
      { property: "og:title", content: "নূর বাগান — পাঠ" },
      { property: "og:description", content: "নূর বাগানের পাঠ, এক ধাপ এক ধাপ করে।" },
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

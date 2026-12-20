import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  LayoutGrid,
  Lock,
  Sprout,
  Star,
  Utensils,
  Volume2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { ChildAvatar } from "@/components/ChildAvatar";
import { OfflineBanner } from "@/components/OfflineBanner";
import { PhoneScreen } from "@/components/PhoneScreen";
import { SceneHost } from "@/components/SceneHost";
import { SkyBackdrop } from "@/components/SkyBackdrop";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ACTIVE_GAMES,
  allLessons,
  gardenItemOfLesson,
  getLesson,
} from "@/features/lessons/lesson-library";
import { PlateDrawing } from "@/features/lessons/scenes/MealSceneFlat";
import { allGamesForChild, pickTodaysLesson } from "@/features/lessons/today";
import { gardenPlacements } from "@/game/garden-items";
import { useTransientPose } from "@/game/use-transient-pose";
import { audioManager } from "@/lib/audio/audio-manager";
import { commonLine } from "@/lib/audio/feedback";
import { voiceSrc } from "@/lib/audio/voice-src";
import { getActiveChildId } from "@/lib/family/active-child";
import { useFamily } from "@/lib/family/use-family";
import { useMeals } from "@/lib/progress/meal-store";
import { mealEntry, mealEligible, mealStars, mealTrees } from "@/lib/progress/meal-rules";
import { useProgress } from "@/lib/progress/use-progress";
import { toBanglaDigits } from "@/lib/bangla";
import { skyStyle, useSky } from "@/lib/use-sky";
import { cn } from "@/lib/utils";

/** Soft colours for the game cards in "সব খেলা", taken from the shared tokens. */
const GAME_TONES = [
  "bg-accent text-accent-foreground",
  "bg-secondary text-secondary-foreground",
  "bg-card text-card-foreground",
] as const;

export const Route = createFileRoute("/home")({
  // The garden is 3D, which only the browser can draw.
  ssr: false,
  // `games` opens "সব খেলা" straight away, for the button at the end of a lesson.
  validateSearch: (search: Record<string, unknown>): { games?: true } =>
    search["games"] === true || search["games"] === "true" ? { games: true } : {},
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
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [gamesOpen, setOpen] = useState(search.games === true);
  const [openGame, setOpenGame] = useState<string | undefined>(undefined);
  const setGamesOpen = (open: boolean) => {
    setOpen(open);
    if (!open && search.games) void navigate({ to: "/home", search: {}, replace: true });
  };
  // A tapped line is said and, while it is said, written in a bubble above the cards.
  const [said, setSaid] = useState<string | null>(null);
  const turn = useRef(0);
  const say = (id: string, bubble = true) => {
    audioManager.unlock();
    turn.current += 1;
    const mine = turn.current;
    setSaid(bubble ? commonLine(id).text : null);
    void audioManager.playVoiceOrWait(voiceSrc(id)).then(() => {
      if (turn.current === mine) setSaid(null);
    });
  };
  useEffect(() => () => audioManager.stopVoice(), []);
  const speaker = (id: string, bubble: boolean) => (
    <Button
      type="button"
      variant="soft"
      size="round"
      aria-label="শুনি"
      data-testid={`say-${id.replace("common/", "")}`}
      onClick={() => say(id, bubble)}
      className="shrink-0 bg-card/95 text-card-foreground shadow-rest"
    >
      <Volume2 aria-hidden="true" />
    </Button>
  );
  const sky = useSky();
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
      ? pickTodaysLesson(allLessons, ACTIVE_GAMES, activeChild.ageBand, rows, new Date(), {
          lessonId: activeChild.todayLessonId,
          day: activeChild.todayLessonDay,
        })
      : undefined;
  const games = useMemo(
    () =>
      activeChild ? allGamesForChild(allLessons, ACTIVE_GAMES, activeChild.ageBand, rows) : [],
    [activeChild, rows],
  );

  const cardClass = "touch-target flex w-full items-center gap-4 rounded-[2rem] p-4 text-left";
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
    <PhoneScreen className="bg-sky" style={skyStyle(sky)}>
      <SkyBackdrop sky={sky} />
      {treeCount > 0 && (
        <p
          className="absolute top-24 right-4 z-10 rounded-full bg-card/95 px-4 py-2 text-lg font-bold shadow-rest"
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
          sky={sky}
          paused={gamesOpen}
          onTapNoor={() => {
            playNoor("wave");
            say("common/home-noor");
          }}
          onTapAmina={() => {
            playAmina("wave");
            say("common/home-amina");
          }}
        />
      </div>

      <Link
        to="/profiles"
        aria-label={activeChild ? `${activeChild.nickname} — অন্য কেউ?` : "তুমি কে?"}
        className="press touch-target absolute top-[max(1rem,env(safe-area-inset-top))] left-4 flex items-center gap-2 rounded-full bg-card/90 py-1 pr-4 pl-1 shadow-rest focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
      >
        <ChildAvatar color={activeChild?.color ?? "leaf"} className="size-14" />
        <span className="max-w-32 truncate text-xl font-bold">{activeChild?.nickname ?? ""}</span>
      </Link>

      <Button
        asChild
        variant="soft"
        size="round"
        className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 bg-card/90 text-muted-foreground"
      >
        <Link to="/parent" aria-label="অভিভাবক">
          <Lock aria-hidden="true" />
        </Link>
      </Button>

      {/* The spoken line, written in the sky so it never covers the characters. */}
      {said !== null && (
        <p
          aria-live="polite"
          data-testid="home-said"
          className="absolute inset-x-5 top-[max(6.5rem,calc(env(safe-area-inset-top)+5.5rem))] z-10 rounded-3xl bg-card/95 px-5 py-3 text-center text-2xl leading-snug font-semibold text-card-foreground shadow-soft"
        >
          {said}
        </p>
      )}

      {/* Only the cards take taps: the gaps between them leave নূর and আমিনা tappable. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-end gap-3 px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] [&>*]:pointer-events-auto">
        <OfflineBanner className="self-stretch" />
        {games.length > 0 && (
          <Button
            type="button"
            variant="soft"
            size="child"
            onClick={() => setGamesOpen(true)}
            data-testid="all-games-button"
            className="bg-card/95 px-6 py-0 text-2xl text-card-foreground [&_svg]:size-7"
          >
            <LayoutGrid aria-hidden="true" />
            সব খেলা
          </Button>
        )}

        {activeChild &&
          mealEligible(activeChild.ageBand) &&
          (entry?.kind === "limit" ? (
            <Card className={cardClass} data-testid="meal-entry">
              <Utensils className="size-12 shrink-0 text-primary" aria-hidden="true" />
              <span className="text-2xl font-bold">{mealContent?.limit_bn}</span>
            </Card>
          ) : (
            <Card asChild tone="tappable" className={cardClass}>
              <Link to="/meal" onClick={() => audioManager.unlock()} data-testid="meal-entry">
                <span className="flex size-20 shrink-0 items-center justify-center rounded-full bg-accent">
                  <svg viewBox="60 165 240 175" className="size-20" aria-hidden="true">
                    <PlateDrawing />
                  </svg>
                </span>
                <span className="text-3xl font-bold">{mealContent?.entry_bn}</span>
              </Link>
            </Card>
          ))}
        {today === undefined ? (
          <Card className={cardClass} data-testid="today-loading">
            <Skeleton className="size-20 shrink-0" />
            <span className="flex min-w-0 flex-1 flex-col gap-3">
              <Skeleton className="h-8 w-40 max-w-full" />
              <Skeleton className="h-6 w-56 max-w-full" />
            </span>
          </Card>
        ) : today.kind === "lesson" ? (
          <div className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <Card asChild tone="tappable" className={cardClass}>
              <Link
                to="/lesson/$lessonId"
                params={{ lessonId: today.lesson.id }}
                onClick={() => audioManager.unlock()}
                data-testid="today-card"
              >
                {cardBody("আজকের পাঠ", `আজ চলো আমরা ${today.lesson.title_bn}`)}
              </Link>
            </Card>
            {speaker("common/home-today", true)}
          </div>
        ) : today.kind === "all-done" ? (
          <Card asChild tone="tappable" className={cardClass}>
            <button type="button" onClick={() => setGamesOpen(true)} data-testid="today-card">
              {cardBody("সব পাঠ শেষ, মাশাআল্লাহ!", "প্রিয় পাঠটি আবার খেলো")}
            </button>
          </Card>
        ) : (
          <Card data-testid="today-card" className={cardClass}>
            {cardBody("আজকের পাঠ", "নতুন পাঠ শীঘ্রই আসছে")}
          </Card>
        )}
      </div>

      <Sheet open={gamesOpen} onOpenChange={setGamesOpen}>
        <SheetContent side="bottom" aria-describedby={undefined} className="h-[92dvh]">
          <SheetHeader>
            <SheetTitle>সব খেলা</SheetTitle>
          </SheetHeader>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 pt-1">
            <p className="min-w-0 text-xl text-muted-foreground" data-testid="games-line">
              {commonLine("common/home-games").text}
            </p>
            {speaker("common/home-games", false)}
          </div>
          <ul className="flex flex-col gap-3 pt-2" data-testid="all-games">
            {games.map((entry, index) => {
              const open = openGame === entry.game;
              return (
                <li key={entry.game} data-testid={`game-${entry.game}`}>
                  <Card
                    asChild
                    tone="tappable"
                    className={cn(
                      "touch-target grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 text-left",
                      GAME_TONES[index % GAME_TONES.length],
                    )}
                  >
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenGame(open ? undefined : entry.game)}
                    >
                      <span className="min-w-0">
                        <span className="block text-2xl leading-tight font-bold">
                          {entry.title}
                        </span>
                        <span className="block text-lg">
                          {toBanglaDigits(entry.lessons.length)}টির মধ্যে{" "}
                          {toBanglaDigits(entry.doneCount)}টি শেষ
                        </span>
                        {entry.audience !== "fits" && (
                          <span className="mt-1 inline-block rounded-full bg-card px-3 py-0.5 text-base font-semibold text-card-foreground">
                            {entry.audience === "older" ? "বড়দের জন্যও" : "ছোটদের জন্যও"}
                          </span>
                        )}
                      </span>
                      <span
                        className="flex shrink-0 items-center gap-1 text-xl font-bold"
                        aria-label={`মোট তারা ${toBanglaDigits(entry.totalStars)}`}
                      >
                        <Star className="size-7 fill-star text-star-edge" aria-hidden="true" />
                        {toBanglaDigits(entry.totalStars)}
                        <ChevronDown
                          className={cn("ml-1 size-7 transition-transform", open && "rotate-180")}
                          aria-hidden="true"
                        />
                      </span>
                    </button>
                  </Card>
                  {open && (
                    <ul className="mt-2 flex flex-col gap-2 pl-3">
                      {entry.lessons.map(({ lesson, done, stars }) => (
                        <li key={lesson.id}>
                          <Card
                            asChild
                            tone="tappable"
                            className="touch-target grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4"
                          >
                            <Link
                              to="/lesson/$lessonId"
                              params={{ lessonId: lesson.id }}
                              onClick={() => audioManager.unlock()}
                              data-testid={`play-${lesson.id}`}
                              data-done={done}
                            >
                              <span className="flex min-w-0 items-center gap-2 text-2xl font-bold">
                                <span className="min-w-0">{lesson.title_bn}</span>
                                {done && (
                                  <Check
                                    className="size-6 shrink-0 text-primary"
                                    aria-label="শেষ হয়েছে"
                                  />
                                )}
                              </span>
                              <span
                                className="flex shrink-0 gap-0.5"
                                aria-label={`তারা ${toBanglaDigits(stars)}`}
                              >
                                {[1, 2, 3].map((n) => (
                                  <Star
                                    key={n}
                                    aria-hidden="true"
                                    className={cn(
                                      "size-6",
                                      n <= stars ? "fill-star text-star-edge" : "text-border",
                                    )}
                                  />
                                ))}
                              </span>
                            </Link>
                          </Card>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </SheetContent>
      </Sheet>
    </PhoneScreen>
  );
}

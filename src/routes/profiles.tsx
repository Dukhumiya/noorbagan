import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Lock } from "lucide-react";

import { ChildAvatar } from "@/components/ChildAvatar";
import { FriendlyState } from "@/components/FriendlyState";
import { OfflineBanner } from "@/components/OfflineBanner";
import { PhoneScreen } from "@/components/PhoneScreen";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { audioManager } from "@/lib/audio/audio-manager";
import { setActiveChildId } from "@/lib/family/active-child";
import { useFamily } from "@/lib/family/use-family";

export const Route = createFileRoute("/profiles")({
  // The family is remembered on the device, which only the browser can read.
  ssr: false,
  head: () => ({
    meta: [
      { title: "নূর বাগান — তুমি কে?" },
      { name: "description", content: "নূর বাগানে নিজের রং ও নাম বেছে নাও।" },
      { property: "og:title", content: "নূর বাগান — তুমি কে?" },
      { property: "og:description", content: "নূর বাগানে নিজের রং ও নাম বেছে নাও।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePicker,
});

function ProfilePicker() {
  const { ready, children } = useFamily();
  const navigate = useNavigate();

  const pick = (id: string) => {
    audioManager.unlock();
    setActiveChildId(id);
    void navigate({ to: "/home" });
  };

  return (
    <PhoneScreen className="flex flex-col overflow-y-auto bg-sky px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <Button
        asChild
        variant="soft"
        size="round"
        className="self-end bg-card/90 text-muted-foreground"
      >
        <Link to="/parent" aria-label="অভিভাবক">
          <Lock aria-hidden="true" />
        </Link>
      </Button>

      <h1 className="text-center text-display font-bold">তুমি কে?</h1>
      <OfflineBanner className="mt-4" />

      {!ready ? (
        <div
          className="my-auto grid grid-cols-2 justify-items-center gap-x-4 gap-y-6 py-6"
          data-testid="profiles-loading"
        >
          {[0, 1].map((spot) => (
            <div key={spot} className="flex w-full max-w-40 flex-col items-center gap-3">
              <Skeleton className="aspect-square w-full rounded-full" />
              <Skeleton className="h-7 w-24" />
            </div>
          ))}
        </div>
      ) : children.length === 0 ? (
        <FriendlyState
          title="আব্বু বা আম্মুকে ডাকো"
          className="flex-1 justify-center gap-5 [&>p]:text-heading"
        >
          <Button asChild size="child" className="text-2xl">
            <Link to="/parent">অভিভাবক</Link>
          </Button>
        </FriendlyState>
      ) : (
        <ul className="my-auto grid grid-cols-2 justify-items-center gap-x-4 gap-y-6 py-6">
          {children.map((child) => (
            <li key={child.id} className="w-full last:odd:col-span-2">
              <button
                type="button"
                onClick={() => pick(child.id)}
                className="press mx-auto flex w-full max-w-40 flex-col items-center gap-2 rounded-[2rem] focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
              >
                <ChildAvatar color={child.color} className="aspect-square w-full shadow-soft" />
                <span className="max-w-full truncate text-title font-bold">{child.nickname}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </PhoneScreen>
  );
}

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Lock } from "lucide-react";

import { ChildAvatar } from "@/components/ChildAvatar";
import { PhoneScreen } from "@/components/PhoneScreen";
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
      <Link
        to="/parent"
        aria-label="অভিভাবক"
        className="touch-target flex size-16 items-center justify-center self-end rounded-full bg-card/60 text-muted-foreground"
      >
        <Lock className="size-6" aria-hidden="true" />
      </Link>

      <h1 className="text-center text-5xl leading-tight font-bold">তুমি কে?</h1>

      {ready && children.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
          <p className="text-3xl font-bold">আব্বু বা আম্মুকে ডাকো</p>
          <Link
            to="/parent"
            className="touch-target flex items-center justify-center rounded-full bg-primary px-8 py-4 text-2xl font-bold text-primary-foreground shadow-soft"
          >
            অভিভাবক
          </Link>
        </div>
      ) : (
        <ul className="my-auto grid grid-cols-2 justify-items-center gap-x-4 gap-y-6 py-6">
          {children.map((child) => (
            <li key={child.id} className="w-full last:odd:col-span-2">
              <button
                type="button"
                onClick={() => pick(child.id)}
                className="mx-auto flex w-full max-w-40 flex-col items-center gap-2 transition-transform active:scale-95"
              >
                <ChildAvatar color={child.color} className="aspect-square w-full shadow-soft" />
                <span className="max-w-full truncate text-2xl font-bold">{child.nickname}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </PhoneScreen>
  );
}

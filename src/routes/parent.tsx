import { createFileRoute, Link } from "@tanstack/react-router";
import { ParentGate } from "@/components/parent/ParentGate";
import { HealthyUseSettings } from "@/components/parent/HealthyUseSettings";
import { useState } from "react";

import { OfflineBanner } from "@/components/OfflineBanner";
import { InstallHint } from "@/components/parent/InstallHint";
import { UpdateCard } from "@/components/parent/UpdateCard";
import { SyncStatus } from "@/components/parent/SyncStatus";
import { VoicePacks } from "@/components/parent/VoicePacks";
import { FriendlyState } from "@/components/FriendlyState";
import { useFamily } from "@/lib/family/use-family";
import { useOnline } from "@/lib/use-online";
import { MealSettings } from "@/components/parent/MealSettings";
import { ParentIntro } from "@/components/parent/ParentIntro";
import { ChildrenManager } from "@/components/parent/ChildrenManager";
import { ProgressPanel } from "@/components/parent/ProgressPanel";
import { TodayLessonPicker } from "@/components/parent/TodayLessonPicker";
import { ParentAuth } from "@/components/parent/ParentAuth";
import { PhoneScreen } from "@/components/PhoneScreen";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { audioManager } from "@/lib/audio/audio-manager";
import { useSession } from "@/lib/auth/use-session";
import { clearFamilyFromDevice } from "@/lib/family/family-store";
import { syncProgressNow } from "@/lib/progress/progress-store";
import { useMuted } from "@/lib/audio/use-muted";

export const Route = createFileRoute("/parent")({
  // The question is random, so it is made in the browser only.
  ssr: false,
  head: () => ({
    meta: [
      { title: "নূর বাগান — অভিভাবক এলাকা" },
      { name: "description", content: "অভিভাবকদের জন্য নূর বাগানের সুরক্ষিত এলাকা।" },
      { property: "og:title", content: "নূর বাগান — অভিভাবক এলাকা" },
      { property: "og:description", content: "অভিভাবকদের জন্য নূর বাগানের সুরক্ষিত এলাকা।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ParentRoute,
});

/** The gate is open only while this screen stays open: leaving it locks it again. */
function ParentRoute() {
  const [unlocked, setUnlocked] = useState(false);
  return unlocked ? <ParentArea /> : <ParentGate onUnlock={() => setUnlocked(true)} />;
}

function ParentArea() {
  const muted = useMuted();
  const { ready, session } = useSession();
  const [signingOut, setSigningOut] = useState(false);
  const online = useOnline();
  const family = useFamily();
  // A brand-new phone without internet: no child can be made yet, so say what is needed.
  const needsInternetFirst = !online && family.ready && family.children.length === 0;

  const signOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    // Unsent lessons go up first, then the family leaves this device.
    await syncProgressNow();
    await supabase.auth.signOut();
    await clearFamilyFromDevice();
    setSigningOut(false);
  };

  return (
    <PhoneScreen className="flex flex-col gap-6 overflow-y-auto bg-paper px-5 *:shrink-0 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <header>
        <h1 className="text-heading font-bold">অভিভাবক এলাকা</h1>
        <p className="mt-1 truncate text-body text-muted-foreground">
          {session ? session.user.email : "শিশুদের profile, অগ্রগতি ও নিয়ম এক জায়গায়।"}
        </p>
      </header>

      <OfflineBanner />
      <ParentIntro />
      <InstallHint />
      <UpdateCard />

      {needsInternetFirst && (
        <Card className="p-5" data-testid="first-run-offline">
          <FriendlyState
            tone="sun"
            title="প্রথমবার শুরু করতে একবার ইন্টারনেট লাগবে"
            note="ইন্টারনেট চালু করে আবার খুলুন। এরপর ইন্টারনেট ছাড়াও খেলা যাবে, ইনশাআল্লাহ।"
          >
            <Button
              type="button"
              size="parent"
              className="mt-2 w-full"
              onClick={() => window.location.reload()}
            >
              আবার চেষ্টা
            </Button>
          </FriendlyState>
        </Card>
      )}

      {!ready ? (
        <Card className="flex flex-col gap-4 p-5" data-testid="parent-loading">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </Card>
      ) : session ? (
        <ChildrenManager />
      ) : (
        <ParentAuth />
      )}

      <SyncStatus />

      {/* Shown for the children this phone remembers, also without internet. */}
      <ProgressPanel />
      <TodayLessonPicker />
      <MealSettings />
      <HealthyUseSettings />
      <VoicePacks />

      <Card asChild className="touch-target flex items-center justify-between gap-4 p-5">
        <label>
          <span className="min-w-0">
            <span className="block text-title font-bold">শব্দ</span>
            <span className="block text-note text-muted-foreground">কণ্ঠ ও প্রকৃতির শব্দ</span>
          </span>
          <Switch
            checked={!muted}
            onCheckedChange={(on) => audioManager.setMuted(!on)}
            aria-label="শব্দ"
            className="mr-3 scale-150"
          />
        </label>
      </Card>

      {session && (
        <Card className="p-5">
          <h2 className="text-title font-bold">Account</h2>
          <p className="mt-1 text-note text-muted-foreground">
            Sign out করলে এই device থেকে শিশুদের profile সরে যাবে।
          </p>
          <Button
            type="button"
            variant="soft"
            size="parent"
            onClick={() => void signOut()}
            disabled={signingOut}
            className="mt-4 w-full"
          >
            {signingOut ? "একটু অপেক্ষা করুন…" : "Sign out"}
          </Button>
        </Card>
      )}

      <Button asChild size="child" className="mt-auto shrink-0 text-2xl">
        <Link to="/profiles">শিশুর পর্দায় ফিরুন</Link>
      </Button>
    </PhoneScreen>
  );
}

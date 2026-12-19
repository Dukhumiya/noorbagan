import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Delete } from "lucide-react";
import { useState } from "react";

import { OfflineBanner } from "@/components/OfflineBanner";
import { InstallHint } from "@/components/parent/InstallHint";
import { MealSettings } from "@/components/parent/MealSettings";
import { ParentIntro } from "@/components/parent/ParentIntro";
import { ChildrenManager } from "@/components/parent/ChildrenManager";
import { ProgressPanel } from "@/components/parent/ProgressPanel";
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
import { toBanglaDigits } from "@/lib/bangla";
import { tapCorrect } from "@/lib/haptics";
import {
  formatGateQuestion,
  GATE_MAX_ANSWER_LENGTH,
  isGateAnswerCorrect,
  makeGateQuestion,
} from "@/lib/parent-gate";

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

const PAD_DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
const padKey = "h-18 rounded-3xl px-0 py-0 text-3xl";

function ParentGate({ onUnlock }: { onUnlock: () => void }) {
  const [question, setQuestion] = useState(() => makeGateQuestion());
  const [typed, setTyped] = useState("");
  const [retry, setRetry] = useState(false);

  const press = (digit: string) => {
    setRetry(false);
    setTyped((current) => (current.length < GATE_MAX_ANSWER_LENGTH ? current + digit : current));
  };

  const submit = () => {
    if (isGateAnswerCorrect(question, typed)) {
      tapCorrect();
      onUnlock();
      return;
    }
    // A wrong answer simply brings a new question: no penalty and no sound.
    setQuestion(makeGateQuestion());
    setTyped("");
    setRetry(true);
  };

  return (
    <PhoneScreen className="flex flex-col bg-paper px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <Button asChild variant="soft" size="round" className="self-start">
        <Link to="/profiles" aria-label="ফিরে যাই">
          <ArrowLeft aria-hidden="true" />
        </Link>
      </Button>

      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <h1 className="text-title font-bold">অভিভাবকদের জন্য</h1>
        <p className="mt-1 text-body text-muted-foreground">উত্তরটি লিখুন</p>
        <p className="mt-6 text-display font-bold" data-testid="gate-question">
          {formatGateQuestion(question)}
        </p>
        <output
          aria-label="আপনার উত্তর"
          className="mt-5 flex h-20 w-40 items-center justify-center rounded-3xl border-2 border-input bg-card text-5xl font-bold shadow-rest"
        >
          {toBanglaDigits(typed)}
        </output>
        <p className="mt-3 min-h-7 text-lg text-muted-foreground" aria-live="polite">
          {retry ? "আবার চেষ্টা করুন" : ""}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {PAD_DIGITS.map((digit) => (
          <Button
            key={digit}
            type="button"
            variant="soft"
            size="child"
            onClick={() => press(digit)}
            className={`${padKey} bg-card text-card-foreground shadow-soft`}
          >
            {toBanglaDigits(digit)}
          </Button>
        ))}
        <Button
          type="button"
          variant="soft"
          size="child"
          aria-label="মুছুন"
          onClick={() => setTyped((current) => current.slice(0, -1))}
          className={padKey}
        >
          <Delete aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="soft"
          size="child"
          onClick={() => press("0")}
          className={`${padKey} bg-card text-card-foreground shadow-soft`}
        >
          {toBanglaDigits("0")}
        </Button>
        <Button
          type="button"
          size="child"
          onClick={submit}
          disabled={typed.length === 0}
          className={`${padKey} text-xl`}
        >
          ঠিক আছে
        </Button>
      </div>
    </PhoneScreen>
  );
}

function ParentArea() {
  const muted = useMuted();
  const { ready, session } = useSession();
  const [signingOut, setSigningOut] = useState(false);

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

      {/* Shown for the children this phone remembers, also without internet. */}
      <ProgressPanel />
      <MealSettings />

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

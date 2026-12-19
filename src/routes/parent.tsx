import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Delete } from "lucide-react";
import { useState } from "react";

import { MealSettings } from "@/components/parent/MealSettings";
import { ChildrenManager } from "@/components/parent/ChildrenManager";
import { ProgressPanel } from "@/components/parent/ProgressPanel";
import { ParentAuth } from "@/components/parent/ParentAuth";
import { PhoneScreen } from "@/components/PhoneScreen";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { audioManager } from "@/lib/audio/audio-manager";
import { useSession } from "@/lib/auth/use-session";
import { clearFamilyFromDevice } from "@/lib/family/family-store";
import { syncProgressNow } from "@/lib/progress/progress-store";
import { useMuted } from "@/lib/audio/use-muted";
import { toBanglaDigits } from "@/lib/bangla";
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
const padKey =
  "touch-target flex h-18 items-center justify-center rounded-3xl text-3xl font-bold transition-transform active:scale-95";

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
      onUnlock();
      return;
    }
    // A wrong answer simply brings a new question: no penalty and no sound.
    setQuestion(makeGateQuestion());
    setTyped("");
    setRetry(true);
  };

  return (
    <PhoneScreen className="flex flex-col bg-background px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <Link
        to="/profiles"
        aria-label="ফিরে যাই"
        className="touch-target flex size-16 items-center justify-center rounded-full bg-secondary text-secondary-foreground"
      >
        <ArrowLeft className="size-7" aria-hidden="true" />
      </Link>

      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <h1 className="text-2xl font-bold">অভিভাবকদের জন্য</h1>
        <p className="mt-1 text-lg text-muted-foreground">উত্তরটি লিখুন</p>
        <p className="mt-6 text-5xl font-bold" data-testid="gate-question">
          {formatGateQuestion(question)}
        </p>
        <output
          aria-label="আপনার উত্তর"
          className="mt-5 flex h-20 w-40 items-center justify-center rounded-3xl border-2 border-border bg-card text-5xl font-bold"
        >
          {toBanglaDigits(typed)}
        </output>
        <p className="mt-3 min-h-7 text-lg text-muted-foreground" aria-live="polite">
          {retry ? "আবার চেষ্টা করুন" : ""}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {PAD_DIGITS.map((digit) => (
          <button
            key={digit}
            type="button"
            onClick={() => press(digit)}
            className={`${padKey} bg-card text-card-foreground shadow-soft`}
          >
            {toBanglaDigits(digit)}
          </button>
        ))}
        <button
          type="button"
          aria-label="মুছুন"
          onClick={() => setTyped((current) => current.slice(0, -1))}
          className={`${padKey} bg-secondary text-secondary-foreground`}
        >
          <Delete className="size-8" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => press("0")}
          className={`${padKey} bg-card text-card-foreground shadow-soft`}
        >
          {toBanglaDigits("0")}
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={typed.length === 0}
          className={`${padKey} bg-primary text-xl whitespace-nowrap text-primary-foreground disabled:opacity-50`}
        >
          ঠিক আছে
        </button>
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
    <PhoneScreen className="flex flex-col gap-6 overflow-y-auto bg-background px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <header>
        <h1 className="text-3xl font-bold">অভিভাবক এলাকা</h1>
        <p className="mt-2 text-lg text-muted-foreground">
          {session ? session.user.email : "Settings ও Dashboard পরে এখানে আসবে।"}
        </p>
      </header>

      {!ready ? (
        <p className="text-lg text-muted-foreground">একটু অপেক্ষা করুন…</p>
      ) : session ? (
        <ChildrenManager />
      ) : (
        <ParentAuth />
      )}

      {/* Shown for the children this phone remembers, also without internet. */}
      <ProgressPanel />
      <MealSettings />

      <label className="touch-target flex items-center justify-between gap-4 rounded-3xl bg-card p-5 shadow-soft">
        <span className="min-w-0">
          <span className="block text-xl font-semibold">শব্দ</span>
          <span className="block text-base text-muted-foreground">কণ্ঠ ও প্রকৃতির শব্দ</span>
        </span>
        <Switch
          checked={!muted}
          onCheckedChange={(on) => audioManager.setMuted(!on)}
          aria-label="শব্দ"
          className="scale-150"
        />
      </label>

      {session && (
        <div className="rounded-3xl bg-card p-5 shadow-soft">
          <button
            type="button"
            onClick={() => void signOut()}
            disabled={signingOut}
            className="touch-target w-full rounded-full bg-secondary px-6 py-3 text-xl font-bold text-secondary-foreground disabled:opacity-50"
          >
            {signingOut ? "একটু অপেক্ষা করুন…" : "Sign out"}
          </button>
          <p className="mt-2 text-base text-muted-foreground">
            Sign out করলে এই device থেকে শিশুদের profile সরে যাবে।
          </p>
        </div>
      )}

      <Link
        to="/profiles"
        className="touch-target mt-auto flex shrink-0 items-center justify-center rounded-full bg-primary px-6 py-4 text-2xl font-bold text-primary-foreground"
      >
        শিশুর পর্দায় ফিরুন
      </Link>
    </PhoneScreen>
  );
}

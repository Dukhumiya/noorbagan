import { Link } from "@tanstack/react-router";
import { ArrowLeft, Delete } from "lucide-react";
import { useState } from "react";
import { PhoneScreen } from "@/components/PhoneScreen";
import { Button } from "@/components/ui/button";
import { toBanglaDigits } from "@/lib/bangla";
import { tapCorrect } from "@/lib/haptics";
import {
  formatGateQuestion,
  GATE_MAX_ANSWER_LENGTH,
  isGateAnswerCorrect,
  makeGateQuestion,
} from "@/lib/parent-gate";
const PAD_DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
const padKey = "h-18 rounded-3xl px-0 py-0 text-3xl";

export function ParentGate({ onUnlock, onBack }: { onUnlock: () => void; onBack?: () => void }) {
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
      {onBack ? (
        <Button
          variant="soft"
          size="round"
          className="self-start"
          aria-label="ফিরে যাই"
          onClick={onBack}
        >
          <ArrowLeft aria-hidden="true" />
        </Button>
      ) : (
        <Button asChild variant="soft" size="round" className="self-start">
          <Link to="/profiles" aria-label="ফিরে যাই">
            <ArrowLeft aria-hidden="true" />
          </Link>
        </Button>
      )}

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

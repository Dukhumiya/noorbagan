import { useCallback, useState } from "react";

import type { VoiceResult } from "@/lib/audio/audio-manager";
import { nextFeedback, sayLine } from "@/lib/audio/feedback";

/**
 * What is said after the child's answer: one calm praise line for a right answer, one
 * kind retry line for a wrong one. Never both, and never before a tap. The line is
 * returned too, so the screen always shows the words that are spoken.
 */
export function useAnswerFeedback() {
  const [praise, setPraise] = useState<string | null>(null);
  const [retry, setRetry] = useState<string | null>(null);

  /** `after`: the clip that names the tapped item; the praise waits for it. */
  const right = useCallback((after?: Promise<VoiceResult>) => {
    const line = nextFeedback("praise");
    setRetry(null);
    setPraise(line.text);
    sayLine(line, after);
  }, []);
  const wrong = useCallback(() => {
    const line = nextFeedback("retry");
    setPraise(null);
    setRetry(line.text);
    sayLine(line);
  }, []);
  const clear = useCallback(() => {
    setPraise(null);
    setRetry(null);
  }, []);

  return { praise, retry, right, wrong, clear };
}

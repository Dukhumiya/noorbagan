import { useCallback, useEffect, useRef, useState } from "react";

import type { PoseName } from "./poses";

/** A resting pose that can be swapped for another pose for a short while. */
export function useTransientPose(resting: PoseName) {
  const [pose, setPose] = useState<PoseName>(resting);
  const timer = useRef<number | undefined>(undefined);

  const play = useCallback(
    (next: PoseName, milliseconds = 2200) => {
      window.clearTimeout(timer.current);
      setPose(next);
      timer.current = window.setTimeout(() => setPose(resting), milliseconds);
    },
    [resting],
  );

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return [pose, play] as const;
}

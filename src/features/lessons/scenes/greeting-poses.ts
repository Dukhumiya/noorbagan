import type { PoseName } from "@/game/poses";

/** Line 0: they meet. Line 1: নূর gives salam. From line 2: আমিনা answers. */
export function greetingPoses(line: number): { noor: PoseName; amina: PoseName } {
  if (line <= 0) return { noor: "idle", amina: "idle" };
  if (line === 1) return { noor: "wave", amina: "idle" };
  return { noor: "idle", amina: "wave" };
}

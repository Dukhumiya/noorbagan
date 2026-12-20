import overrides from "../../content/voice-roles.json";

import { VOICE_ROLES, type VoiceRole } from "./voices";

/** Where in the content a voice id is used; decides who speaks it. */
export type VoiceUse =
  | { step: "intro"; character: "noor" | "amina" }
  /** A watch narration line, the meal rest story or its opening line. */
  | { step: "story" }
  | { step: "mission" }
  | { step: "other" };

export const isVoiceRole = (value: unknown): value is VoiceRole =>
  typeof value === "string" && (VOICE_ROLES as readonly string[]).includes(value);

/**
 * Who speaks a voice id. An entry in src/content/voice-roles.json wins; otherwise the
 * first rule that matches:
 *  1. an intro step: its character;
 *  2. watch narration, the meal rest voices and the daily break: story;
 *  3. a mission and every "common/retry-*": amina;
 *  4. "common/praise-*" and "common/reward-*": cheer;
 *  5. everything else: noor.
 */
export function voiceRole(
  id: string,
  use: VoiceUse = { step: "other" },
  exceptions: Record<string, unknown> = overrides,
): VoiceRole {
  const exception = exceptions[id];
  if (isVoiceRole(exception)) return exception;
  if (use.step === "intro") return use.character;
  if (use.step === "story" || id === "healthy-use-break") return "story";
  if (use.step === "mission" || id.startsWith("common/retry-")) return "amina";
  if (id.startsWith("common/praise-") || id.startsWith("common/reward-")) return "cheer";
  return "noor";
}

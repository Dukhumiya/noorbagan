import { z } from "zod";

import raw from "@/content/salah-postures.json";
import type { CharacterVariant } from "@/game/poses";
import { SALAH_POSES, type SalahPoseId } from "@/game/salah-poses";

/**
 * Names of the salah postures and, for each, the boys' and girls' difference per Hanafi
 * practice. That difference is content the owner fills in: until `filled` is true nothing
 * about it is shown, and both figures show the same posture.
 */
const postureSchema = z.object({
  id: z.enum(SALAH_POSES),
  name_bn: z.string().trim().min(1),
  gender_difference: z.object({
    filled: z.boolean(),
    noor_note_bn: z.string(),
    amina_note_bn: z.string(),
  }),
});
export type SalahPosture = z.infer<typeof postureSchema>;

const parsed = z
  .object({ verified: z.boolean(), postures: z.array(postureSchema) })
  .safeParse(raw);
export const salahPostures: readonly SalahPosture[] = parsed.success ? parsed.data.postures : [];
export const salahContentVerified = parsed.success ? parsed.data.verified : false;

export function getPosture(id: SalahPoseId): SalahPosture | undefined {
  return salahPostures.find((posture) => posture.id === id);
}

/** The note for the chosen figure, only once the owner has filled the difference in. */
export function genderNote(id: SalahPoseId, variant: CharacterVariant): string | undefined {
  const difference = getPosture(id)?.gender_difference;
  if (!difference?.filled) return undefined;
  const note = (variant === "noor" ? difference.noor_note_bn : difference.amina_note_bn).trim();
  return note.length > 0 ? note : undefined;
}

/**
 * Every generated voice is named here and nowhere else.
 * To switch the whole app to one, two or four voices, change ACTIVE_SET.
 */
export type VoiceRole = "noor" | "amina" | "cheer" | "story";

export const VOICE_ROLES: readonly VoiceRole[] = ["noor", "amina", "cheer", "story"];

export const VOICE_SETS = {
  one: { noor: "Achird", amina: "Achird", cheer: "Achird", story: "Achird" },
  two: { noor: "Achird", amina: "Sulafat", cheer: "Achird", story: "Achird" },
  four: { noor: "Achird", amina: "Sulafat", cheer: "Puck", story: "Enceladus" },
} as const;

export const ACTIVE_SET: keyof typeof VOICE_SETS = "four"; // the ONE line to change

export const ALTERNATES = { cheerFemale: "Autonoe", storyFemale: "Achernar" };

export const VOICE_STYLE: Record<VoiceRole, string> = {
  noor: "Warm, patient young male teacher, standard Bangladeshi Bangla, slow and clear for a 4-8 year old, a smile in the voice.",
  amina:
    "Gentle, kind young female voice, standard Bangladeshi Bangla, soft and reassuring, never disappointed.",
  cheer:
    "Happy and bright but calm, never shouting, never like an advert, standard Bangladeshi Bangla.",
  story: "Calm storyteller, slow and soothing with small pauses, standard Bangladeshi Bangla.",
};

/**
 * The one voice that reads Arabic: letters, words, numbers, duas, salah recitations and
 * Qur'an words. The owner chose it; its clips stay unreviewed until a teacher or qari checks them.
 * The four Bangla voices above never read Arabic, and this voice never reads Bangla.
 */
export const ARABIC_VOICE = "ar-001-training-2";
export const ARABIC_VOICE_STYLE =
  "Careful Arabic teacher reading to young children: slow, clear, every sound fully pronounced, plain speech with no singing or melody.";

/** The voice that speaks a role in the active set. */
export function voiceFor(role: VoiceRole): string {
  return VOICE_SETS[ACTIVE_SET][role];
}

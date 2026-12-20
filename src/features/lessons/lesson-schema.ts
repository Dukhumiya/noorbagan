import { z } from "zod";

import { GARDEN_ITEM_IDS } from "@/game/garden-items";
import { POSE_NAMES } from "@/game/poses";
import { SALAH_POSES } from "@/game/salah-poses";
import { AGE_BANDS } from "@/lib/family/child-rules";

import { WUDU_GUIDANCE, WUDU_PARTS } from "./wudu-rules";

/**
 * The shape of a lesson file in src/content/lessons/<game>/<lesson-id>.json.
 * Lessons are data: text, steps and duas are edited there, never in components.
 */
const text = z.string().trim().min(1);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
/** A voice id names a recording: public/audio/voice/<id>.mp3. */
const voiceId = z.string().regex(/^[a-z0-9]+(?:[/_-][a-z0-9]+)*$/);

const introStep = z.object({
  type: z.literal("intro"),
  character: z.enum(["noor", "amina"]),
  pose: z.enum(POSE_NAMES),
  voice: voiceId,
  subtitle_bn: text,
});

const watchStep = z.object({
  type: z.literal("watch"),
  /** Name of a scene in the lesson scene registry. */
  scene: slug,
  /** The "salah-pose" scene shows this posture. */
  posture: z.enum(SALAH_POSES).optional(),
  narration: z.array(z.object({ voice: voiceId, subtitle_bn: text })).min(1),
});

/** Mirror mode: a large still posture card and a voice. The child copies it; no camera. */
const mirrorStep = z.object({
  type: z.literal("mirror"),
  posture: z.enum(SALAH_POSES),
  title_bn: text,
  note_bn: text,
  voice: voiceId,
});

/** Posture cards the child taps in the right order. Listed in order; shown mixed up. */
const cardOrderStep = z.object({
  type: z.literal("card_order"),
  prompt_bn: text,
  hint_bn: text,
  voice: voiceId.optional(),
  items: z
    .array(z.object({ id: slug, posture: z.enum(SALAH_POSES), label_bn: text, voice: voiceId }))
    .min(2)
    .max(9),
});

/** A walk through salah: one posture at a time with the words said in it, from duas.json. */
const reciteStep = z.object({
  type: z.literal("recite"),
  scene: z.literal("salah-pose"),
  title_bn: text,
  parts: z
    .array(
      z.object({
        posture: z.enum(SALAH_POSES),
        label_bn: text,
        /** Id of a text in src/content/duas.json. */
        dua: slug.optional(),
        /** Spoken when the part has no dua. */
        voice: voiceId.optional(),
        turn: z.enum(["right", "left"]).optional(),
      }),
    )
    .min(1)
    .max(10),
});

const tapSequenceStep = z.object({
  type: z.literal("tap_sequence"),
  prompt_bn: text,
  voice: voiceId.optional(),
  hint_bn: text,
  /** Listed in the right order; the player shows them mixed up. */
  items: z
    .array(z.object({ id: slug, label_bn: text, voice: voiceId }))
    .min(2)
    .max(5),
});

const wuduSequenceStep = z.object({
  type: z.literal("wudu_sequence"),
  scene: z.literal("wudu-ghat"),
  /** How much order help this day gives: full, highlight only, hint after a miss, or none. */
  guidance: z.enum(WUDU_GUIDANCE),
  prompt_bn: text,
  hint_bn: text,
  voice: voiceId,
  items: z
    .array(
      z.object({
        id: slug,
        part: z.enum(WUDU_PARTS),
        label_bn: text,
        voice: voiceId,
        pours: z.number().int().min(1).max(3),
        water: z.boolean(),
      }),
    )
    .min(2)
    .max(12),
});

const chooseStep = z.object({
  type: z.literal("choose"),
  prompt_bn: text,
  /** Large Arabic shown above the question. */
  prompt_glyph: text.optional(),
  voice: voiceId.optional(),
  hint_bn: text,
  options: z
    .array(
      z.object({
        id: slug,
        /** With a glyph, this is only the spoken name ("প্রথমটি"); it is not shown. */
        label_bn: text,
        picture: slug.optional(),
        /** A large Arabic letter or word shown instead of the label. */
        glyph: text.optional(),
      }),
    )
    .min(2)
    .max(3),
  answer: slug,
});

const duaText = z.object({
  arabic: text,
  pronunciation_bn: text,
  meaning_bn: text,
  voice: voiceId,
  verified: z.boolean(),
});
const duaStep = z.object({
  type: z.literal("dua"),
  age_bands: z.array(z.enum(AGE_BANDS)).optional(),
  reminder: duaText.extend({ label_bn: text }).optional(),
  arabic: text,
  pronunciation_bn: text,
  meaning_bn: text,
  voice: voiceId,
  /** Stays false until a scholar has checked this text. */
  verified: z.boolean(),
});

/** One Arabic letter, mark, word or number shown large, with how it is read and what it means. */
const glyphCardStep = z.object({
  type: z.literal("glyph_card"),
  arabic: text,
  pronunciation_bn: text,
  meaning_bn: text,
  voice: voiceId,
  note_bn: text.optional(),
  /** Where the word is found; shown small at the bottom. */
  source_bn: text.optional(),
  /** Stays false until a scholar or qari has checked this card. */
  verified: z.boolean(),
});

const missionStep = z.object({
  type: z.literal("mission"),
  task_bn: text,
  voice: voiceId.optional(),
});

const rewardStep = z.object({
  type: z.literal("reward"),
  /** Always 1, 2 or 3: a finished lesson never gives 0 stars. */
  stars: z.number().int().min(1).max(3),
  garden_item: z.enum(GARDEN_ITEM_IDS),
});

const interactiveStep = z.object({
  type: z.literal("interactive_scene"),
  scene: slug,
  interaction: z.enum(["wash", "right-hand"]),
  prompt_bn: text,
  hint_bn: text,
  voice: voiceId,
  items: z.array(z.object({ id: slug, label_bn: text, voice: voiceId.optional() })).min(1),
  day_four_bn: text.optional(),
  day_four_voice: voiceId.optional(),
});
const restStep = z.object({
  type: z.literal("rest"),
  prompt_bn: text,
  parent_label_bn: text,
  story_voice: voiceId,
  opening_voice: voiceId,
});
export const stepSchema = z.discriminatedUnion("type", [
  introStep,
  watchStep,
  tapSequenceStep,
  wuduSequenceStep,
  chooseStep,
  mirrorStep,
  cardOrderStep,
  reciteStep,
  duaStep,
  glyphCardStep,
  missionStep,
  rewardStep,
  interactiveStep,
  restStep,
]);

function hasRepeats(ids: readonly string[]): boolean {
  return new Set(ids).size !== ids.length;
}

export const lessonSchema = z
  .object({
    id: slug,
    game: slug,
    title_bn: text,
    age_bands: z.array(z.enum(AGE_BANDS)).min(1),
    day_order: z.number().int().min(1),
    verified: z.boolean(),
    mode: z.enum(["daily", "meal"]).default("daily"),
    /** Wudu lessons let the child pick নূর or আমিনা for this playthrough only. */
    character_choice: z.boolean().optional(),
    /** The question on that choice screen; wudu lessons use their own default. */
    character_choice_bn: text.optional(),
    meal_content: z
      .object({
        story_bn: text,
        story_verified: z.boolean(),
        entry_bn: text,
        limit_bn: text,
        reward_bn: text,
        back_bn: text,
        garden_count_bn: text,
        settings_title_bn: text,
        settings_tip_bn: text,
        stages: z
          .array(
            z.object({
              stage: z.number().int().min(1).max(3),
              label_bn: text,
              explanation_bn: text,
            }),
          )
          .length(3),
      })
      .optional(),
    steps: z.array(stepSchema).min(1),
  })
  .superRefine((lesson, context) => {
    const rewards = lesson.steps.filter((step) => step.type === "reward").length;
    if (rewards !== 1 || lesson.steps.at(-1)?.type !== "reward") {
      context.addIssue({ code: "custom", message: "a lesson ends with exactly one reward step" });
    }
    lesson.steps.forEach((step, index) => {
      if (
        (step.type === "tap_sequence" ||
          step.type === "wudu_sequence" ||
          step.type === "card_order") &&
        hasRepeats(step.items.map((item) => item.id))
      ) {
        context.addIssue({ code: "custom", message: `step ${index}: item ids repeat` });
      }
      if (step.type === "choose") {
        const ids = step.options.map((option) => option.id);
        if (hasRepeats(ids) || !ids.includes(step.answer)) {
          context.addIssue({
            code: "custom",
            message: `step ${index}: answer must be one unique option`,
          });
        }
      }
    });
  });

export type Lesson = z.infer<typeof lessonSchema>;
export type LessonStep = z.infer<typeof stepSchema>;
export type StepType = LessonStep["type"];
export type StepOf<T extends StepType> = Extract<LessonStep, { type: T }>;

export const STEP_TYPES = [
  "intro",
  "watch",
  "tap_sequence",
  "choose",
  "dua",
  "mission",
  "reward",
] as const satisfies readonly StepType[];

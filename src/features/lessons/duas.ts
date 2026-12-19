import { z } from "zod";

import raw from "@/content/duas.json";

/**
 * Arabic texts shared by lessons, from src/content/duas.json. Each one is shown with its
 * Bangla pronunciation and meaning, and stays `verified: false` until a scholar checks it.
 */
const text = z.string().trim().min(1);
const duaSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title_bn: text,
  voice: z.string().regex(/^[a-z0-9]+(?:[/_-][a-z0-9]+)*$/),
  verified: z.boolean(),
  lines: z.array(z.object({ arabic: text, pronunciation_bn: text, meaning_bn: text })).min(1),
});
export type Dua = z.infer<typeof duaSchema>;

const parsed = z.object({ duas: z.array(duaSchema) }).safeParse(raw);
export const duaErrors: string[] = parsed.success
  ? []
  : parsed.error.issues.map((issue) => `duas.json: ${issue.path.join(".")} ${issue.message}`);
export const allDuas: readonly Dua[] = parsed.success ? parsed.data.duas : [];

export function getDua(id: string | undefined): Dua | undefined {
  return id === undefined ? undefined : allDuas.find((dua) => dua.id === id);
}

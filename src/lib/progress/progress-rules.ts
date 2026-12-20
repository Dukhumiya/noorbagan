/** Rules for saving lesson progress on the device and sending it on later. */
export const SYNC_INTERVAL_MS = 60_000;
export const SYNC_BATCH_SIZE = 100;

export interface LocalProgress {
  /** `${childId}:${lessonId}`: one row per child and lesson. */
  key: string;
  childId: string;
  lessonId: string;
  completedAt: string;
  stars: number;
  missionConfirmed: boolean;
  /** A wudu lesson finished with water left earns a bonus flower. */
  waterSaved: boolean;
  synced: boolean;
  /** Changes on every local write, so a sync never marks a newer write as sent. */
  updatedAt: number;
}

export interface ProgressInput {
  childId: string;
  lessonId: string;
  stars: number;
  missionConfirmed?: boolean;
  waterSaved?: boolean;
}

export function progressKey(childId: string, lessonId: string): string {
  return `${childId}:${lessonId}`;
}

/** Stars are always 1, 2 or 3. */
export function clampStars(stars: number): number {
  if (!Number.isFinite(stars)) return 1;
  return Math.min(3, Math.max(1, Math.round(stars)));
}

/** How long to wait so that Supabase is contacted at most once per minute. */
export function msUntilNextSync(now: number, lastSyncAt: number): number {
  return Math.min(SYNC_INTERVAL_MS, Math.max(0, lastSyncAt + SYNC_INTERVAL_MS - now));
}

/** A repeated lesson keeps its first date, its best stars and a confirmed mission. */
export function mergeProgress(
  existing: LocalProgress | undefined,
  input: ProgressInput,
  now: number,
): LocalProgress {
  return {
    key: progressKey(input.childId, input.lessonId),
    childId: input.childId,
    lessonId: input.lessonId,
    completedAt: existing?.completedAt ?? new Date(now).toISOString(),
    stars: Math.max(existing?.stars ?? 1, clampStars(input.stars)),
    missionConfirmed: (existing?.missionConfirmed ?? false) || (input.missionConfirmed ?? false),
    waterSaved: (existing?.waterSaved ?? false) || (input.waterSaved ?? false),
    synced: false,
    updatedAt: now,
  };
}

export function toRemoteRow(row: LocalProgress) {
  return {
    child_id: row.childId,
    lesson_id: row.lessonId,
    completed_at: row.completedAt,
    stars: row.stars,
    mission_confirmed: row.missionConfirmed,
    water_saved: row.waterSaved,
  };
}

/** Rows still to send, only for children this family has, cut into batches. */
export function pendingBatches(
  rows: readonly LocalProgress[],
  childIds: ReadonlySet<string>,
  batchSize: number = SYNC_BATCH_SIZE,
): LocalProgress[][] {
  const pending = rows.filter((row) => !row.synced && childIds.has(row.childId));
  const batches: LocalProgress[][] = [];
  for (let start = 0; start < pending.length; start += batchSize) {
    batches.push(pending.slice(start, start + batchSize));
  }
  return batches;
}

/** How many saved rows (lessons, meals, daily use) still wait to be sent for these children. */
export function countPending(
  stores: readonly (readonly { childId: string; synced: boolean }[])[],
  childIds: ReadonlySet<string>,
): number {
  let pending = 0;
  for (const rows of stores)
    for (const row of rows) if (!row.synced && childIds.has(row.childId)) pending += 1;
  return pending;
}

/** A parent confirms a mission: the row changes on the device and is sent on later. */
export function confirmMissionRow(existing: LocalProgress, now: number): LocalProgress {
  return { ...existing, missionConfirmed: true, synced: false, updatedAt: now };
}

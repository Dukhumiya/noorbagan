import { syncUsage } from "./usage-store";
import { syncMeals } from "./meal-store";
import { syncMealSetting } from "@/lib/family/meal-settings";

import { supabase } from "@/integrations/supabase/client";
import { familyStore, loadFamily, syncLessonPicks } from "@/lib/family/family-store";
import { getAllRows, getRow, putRows } from "@/lib/local-db";

import {
  confirmMissionRow,
  mergeProgress,
  msUntilNextSync,
  pendingBatches,
  progressKey,
  toRemoteRow,
  type LocalProgress,
  type ProgressInput,
} from "./progress-rules";

/**
 * Progress is written to the device first. A sync then sends the unsent rows to Supabase
 * in batches, at most once per minute, and never from a tap directly.
 */
const LAST_SYNC_KEY = "nb:last-progress-sync";

let timer: number | undefined;
let running = false;

function readLastSync(): number {
  try {
    return Number(window.localStorage.getItem(LAST_SYNC_KEY)) || 0;
  } catch {
    return 0;
  }
}

function writeLastSync(at: number): void {
  try {
    window.localStorage.setItem(LAST_SYNC_KEY, String(at));
  } catch {
    // Without storage the limit still holds while the app stays open.
  }
}

let lastSyncAt: number | undefined;

const listeners = new Set<() => void>();

/** Screens that show progress listen here and read it again after a local change. */
export function subscribeProgress(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function progressChanged(): void {
  for (const listener of listeners) listener();
}

/** Saves a finished lesson on the device and asks for a sync later. */
export async function recordProgress(input: ProgressInput): Promise<void> {
  const existing = await getRow<LocalProgress>(
    "progress",
    progressKey(input.childId, input.lessonId),
  );
  await putRows("progress", [mergeProgress(existing, input, Date.now())]);
  progressChanged();
  requestProgressSync();
}

/** Marks a lesson's real-world mission as done. Only the Parent Area calls this. */
export async function confirmMission(childId: string, lessonId: string): Promise<void> {
  const existing = await getRow<LocalProgress>("progress", progressKey(childId, lessonId));
  if (!existing || existing.missionConfirmed) return;
  await putRows("progress", [confirmMissionRow(existing, Date.now())]);
  progressChanged();
  requestProgressSync();
}

export function getAllProgress(): Promise<LocalProgress[]> {
  return getAllRows<LocalProgress>("progress");
}

export async function getChildProgress(childId: string): Promise<LocalProgress[]> {
  const rows = await getAllRows<LocalProgress>("progress");
  return rows.filter((row) => row.childId === childId);
}

/** Sends the unsent rows now. Returns false when nothing could be sent. */
export async function syncProgressNow(): Promise<boolean> {
  if (running || !navigator.onLine) return false;
  lastSyncAt ??= readLastSync();
  if (msUntilNextSync(Date.now(), lastSyncAt) > 0) {
    requestProgressSync();
    return false;
  }
  running = true;
  try {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return false;

    await loadFamily();
    const childIds = new Set(familyStore.getState().children.map((child) => child.id));
    const batches = pendingBatches(await getAllRows<LocalProgress>("progress"), childIds);

    lastSyncAt = Date.now();
    writeLastSync(lastSyncAt);

    for (const batch of batches) {
      const { error } = await supabase
        .from("progress")
        .upsert(batch.map(toRemoteRow), { onConflict: "child_id,lesson_id" });
      if (error) return false;

      const current = await getAllRows<LocalProgress>("progress");
      const sent = new Map(batch.map((row) => [row.key, row.updatedAt]));
      await putRows(
        "progress",
        current
          .filter((row) => sent.get(row.key) === row.updatedAt)
          .map((row) => ({ ...row, synced: true })),
      );
    }
    const mealsOK = await syncMeals(childIds);
    const settingsOK = await syncMealSetting(data.session.user.id);
    const usageOK = await syncUsage(childIds);
    const picksOK = await syncLessonPicks();
    return mealsOK && settingsOK && usageOK && picksOK;
  } catch {
    return false;
  } finally {
    running = false;
  }
}

/** Plans one sync for when the one-minute limit allows it. Calling it often is free. */
export function requestProgressSync(): void {
  if (typeof window === "undefined" || timer !== undefined) return;
  lastSyncAt ??= readLastSync();
  timer = window.setTimeout(
    () => {
      timer = undefined;
      void syncProgressNow();
    },
    msUntilNextSync(Date.now(), lastSyncAt),
  );
}

let started = false;

/** Syncs when the app opens and whenever the internet comes back. */
export function startProgressSync(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  window.addEventListener("online", requestProgressSync);
  requestProgressSync();
}

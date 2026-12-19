import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getAllRows, getRow, putRows } from "@/lib/local-db";
import { finishMeal, mealEntry, mealKey, type MealSession } from "./meal-rules";
import { requestProgressSync } from "./progress-store";

const listeners = new Set<() => void>();
function changed() {
  for (const fn of listeners) fn();
}
export const getMeals = () => getAllRows<MealSession>("meals");
export function useMeals() {
  const [rows, setRows] = useState<MealSession[]>();
  useEffect(() => {
    let alive = true;
    const read = () => {
      void getMeals()
        .then((r) => {
          if (alive) setRows(r);
        })
        .catch(() => {
          if (alive) setRows([]);
        });
    };
    read();
    listeners.add(read);
    return () => {
      alive = false;
      listeners.delete(read);
    };
  }, []);
  return rows;
}
let reserving: Promise<MealSession | undefined> | undefined;
export function startMeal(childId: string): Promise<MealSession | undefined> {
  reserving ??= (async () => {
    const now = new Date();
    const entry = mealEntry(await getMeals(), childId, now);
    if (entry.kind === "limit") return undefined;
    if (entry.kind === "resume") return entry.session;
    const row: MealSession = {
      key: mealKey(childId, entry.day, entry.slot),
      id: crypto.randomUUID(),
      childId,
      localDay: entry.day,
      dailySlot: entry.slot,
      startedAt: now.toISOString(),
      completedAt: null,
      stepIndex: 0,
      restAudioStarted: false,
      synced: false,
      updatedAt: now.getTime(),
    };
    await putRows("meals", [row]);
    changed();
    requestProgressSync();
    return row;
  })().finally(() => {
    reserving = undefined;
  });
  return reserving;
}
export async function updateMealStep(key: string, stepIndex: number, restAudioStarted?: boolean) {
  const row = await getRow<MealSession>("meals", key);
  if (!row || row.completedAt) return;
  await putRows("meals", [
    { ...row, stepIndex, restAudioStarted: restAudioStarted ?? row.restAudioStarted },
  ]);
  changed();
}
export async function completeMeal(key: string) {
  const row = await getRow<MealSession>("meals", key);
  if (!row) throw new Error("meal not saved");
  await putRows("meals", [finishMeal(row, Date.now())]);
  changed();
  requestProgressSync();
}
export async function refreshMeals(childIds: ReadonlySet<string>) {
  const { data, error } = await supabase
    .from("meal_sessions")
    .select("id,child_id,local_day,daily_slot,started_at,completed_at,updated_at");
  if (error) return;
  const rows = await getMeals();
  const existing = new Map(rows.map((r) => [r.key, r]));
  const merged = data
    .filter((r) => childIds.has(r.child_id))
    .map((r) => {
      const key = mealKey(r.child_id, r.local_day, r.daily_slot);
      const local = existing.get(key);
      if (local && !local.synced) return local;
      return {
        key,
        id: r.id,
        childId: r.child_id,
        localDay: r.local_day,
        dailySlot: r.daily_slot,
        startedAt: r.started_at,
        completedAt: r.completed_at,
        stepIndex: local?.stepIndex ?? 0,
        restAudioStarted: local?.restAudioStarted ?? false,
        synced: true,
        updatedAt: Date.parse(r.updated_at),
      } satisfies MealSession;
    });
  await putRows("meals", merged);
  changed();
}
export async function syncMeals(childIds: ReadonlySet<string>): Promise<boolean> {
  const rows = (await getMeals()).filter((r) => !r.synced && childIds.has(r.childId));
  // Read existing canonical slots first so two devices cannot overwrite a completion with null.
  if (!rows.length) return true;
  const { data: remote, error: readError } = await supabase
    .from("meal_sessions")
    .select("child_id,local_day,daily_slot,started_at,completed_at");
  if (readError) return false;
  const known = new Map(remote.map((r) => [mealKey(r.child_id, r.local_day, r.daily_slot), r]));
  for (let offset = 0; offset < rows.length; offset += 100) {
    const batch = rows.slice(offset, offset + 100);
    const payload = batch.map((r) => {
      const previous = known.get(r.key);
      return {
        child_id: r.childId,
        local_day: r.localDay,
        daily_slot: r.dailySlot,
        started_at: previous?.started_at ?? r.startedAt,
        completed_at: previous?.completed_at ?? r.completedAt,
      };
    });
    const { data, error } = await supabase
      .from("meal_sessions")
      .upsert(payload, { onConflict: "child_id,local_day,daily_slot" })
      .select("id,child_id,local_day,daily_slot,completed_at");
    if (error) return false;
    const returned = new Map(data.map((r) => [mealKey(r.child_id, r.local_day, r.daily_slot), r]));
    const saved: MealSession[] = [];
    for (const sent of batch) {
      const current = await getRow<MealSession>("meals", sent.key);
      const result = returned.get(sent.key);
      if (current && result && current.updatedAt === sent.updatedAt)
        saved.push({ ...current, id: result.id, completedAt: result.completed_at, synced: true });
    }
    await putRows("meals", saved);
  }
  changed();
  return true;
}

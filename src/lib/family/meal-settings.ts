import { supabase } from "@/integrations/supabase/client";
import { getAllRows, getRow, putRows } from "@/lib/local-db";
import { requestProgressSync } from "@/lib/progress/progress-store";
import { useEffect, useState } from "react";

interface MealSetting {
  parentId: string;
  stage: number;
  synced: boolean;
  updatedAt: number;
}
const listeners = new Set<() => void>();
function changed() {
  for (const fn of listeners) fn();
}
export async function readMealSetting(): Promise<MealSetting | undefined> {
  return (await getAllRows<MealSetting>("familySettings"))[0];
}
export function useMealSetting() {
  const [setting, setSetting] = useState<MealSetting>();
  useEffect(() => {
    let alive = true;
    const read = () => {
      void readMealSetting().then((s) => {
        if (alive) setSetting(s);
      });
    };
    read();
    listeners.add(read);
    return () => {
      alive = false;
      listeners.delete(read);
    };
  }, []);
  return setting;
}
export async function saveMealStage(stage: number): Promise<boolean> {
  if (![1, 2, 3].includes(stage)) return false;
  const { data } = await supabase.auth.getSession();
  if (!data.session) return false;
  await putRows("familySettings", [
    { parentId: data.session.user.id, stage, synced: false, updatedAt: Date.now() },
  ]);
  changed();
  requestProgressSync();
  return true;
}
export async function refreshMealSetting(parentId: string) {
  const existing = await getRow<MealSetting>("familySettings", parentId);
  if (existing && !existing.synced) return;
  const { data, error } = await supabase
    .from("family_settings")
    .select("meal_mode_stage,updated_at")
    .eq("parent_id", parentId)
    .maybeSingle();
  if (error || !data) return;
  await putRows("familySettings", [
    {
      parentId,
      stage: [1, 2, 3].includes(data.meal_mode_stage) ? data.meal_mode_stage : 1,
      synced: true,
      updatedAt: Date.parse(data.updated_at),
    },
  ]);
  changed();
}
export async function syncMealSetting(parentId: string): Promise<boolean> {
  const row = await getRow<MealSetting>("familySettings", parentId);
  if (!row || row.synced) return true;
  const { error } = await supabase
    .from("family_settings")
    .update({ meal_mode_stage: row.stage })
    .eq("parent_id", parentId)
    .select("parent_id")
    .single();
  if (error) return false;
  const current = await getRow<MealSetting>("familySettings", parentId);
  if (current?.updatedAt === row.updatedAt)
    await putRows("familySettings", [{ ...row, synced: true }]);
  changed();
  return true;
}

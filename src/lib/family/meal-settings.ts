import { supabase } from "@/integrations/supabase/client";
import { getAllRows, getRow, mutateRow } from "@/lib/local-db";
import { requestProgressSync } from "@/lib/progress/progress-store";
import { DAILY_LIMITS } from "@/lib/healthy-use/rules";
import { districts } from "@/lib/healthy-use/prayers";
import { useEffect, useState } from "react";
export interface FamilySetting {
  parentId: string;
  stage: number;
  dailyLimitMinutes: number;
  salahPause: boolean;
  district: string;
  synced: boolean;
  updatedAt: number;
}
export const defaultSetting = {
  stage: 1,
  dailyLimitMinutes: 20,
  salahPause: true,
  district: "Dhaka",
};
const listeners = new Set<() => void>();
export function subscribeSettings(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function changed() {
  for (const fn of listeners) fn();
}
export function normalizeSetting(
  row: Partial<FamilySetting> & { parentId: string },
): FamilySetting {
  return { ...defaultSetting, synced: true, updatedAt: 0, ...row };
}
export async function readMealSetting(): Promise<FamilySetting | undefined> {
  const row = (await getAllRows<FamilySetting>("familySettings"))[0];
  return row ? normalizeSetting(row) : undefined;
}
export function useMealSetting() {
  const [setting, setSetting] = useState<FamilySetting>();
  useEffect(() => {
    let alive = true;
    const read = () => {
      void readMealSetting().then((s) => {
        if (alive) setSetting(s);
      });
    };
    read();
    const off = subscribeSettings(read);
    return () => {
      alive = false;
      off();
    };
  }, []);
  return setting;
}
export async function saveFamilySetting(patch: Partial<typeof defaultSetting>): Promise<boolean> {
  if (patch.stage !== undefined && ![1, 2, 3].includes(patch.stage)) return false;
  if (
    patch.dailyLimitMinutes !== undefined &&
    !DAILY_LIMITS.some((n) => n === patch.dailyLimitMinutes)
  )
    return false;
  if (patch.district !== undefined && !districts.some((d) => d.name === patch.district))
    return false;
  const { data } = await supabase.auth.getSession();
  if (!data.session) return false;
  const parentId = data.session.user.id;
  await mutateRow<FamilySetting>("familySettings", parentId, (row) => ({
    ...normalizeSetting(row ?? { parentId }),
    ...patch,
    synced: false,
    updatedAt: Math.max(Date.now(), (row?.updatedAt ?? 0) + 1),
  }));
  changed();
  requestProgressSync();
  return true;
}
export const saveMealStage = (stage: number) => saveFamilySetting({ stage });
export async function refreshMealSetting(parentId: string) {
  const existing = await getRow<FamilySetting>("familySettings", parentId);
  if (existing && !existing.synced) return;
  const { data, error } = await supabase
    .from("family_settings")
    .select("meal_mode_stage,daily_limit_minutes,salah_pause,district,updated_at")
    .eq("parent_id", parentId)
    .maybeSingle();
  if (error || !data) return;
  await mutateRow<FamilySetting>("familySettings", parentId, (current) =>
    current && !current.synced
      ? current
      : {
          parentId,
          stage: data.meal_mode_stage,
          dailyLimitMinutes: data.daily_limit_minutes,
          salahPause: data.salah_pause,
          district: data.district,
          synced: true,
          updatedAt: Date.parse(data.updated_at),
        },
  );
  changed();
}
export async function syncMealSetting(parentId: string): Promise<boolean> {
  const saved = await getRow<FamilySetting>("familySettings", parentId);
  if (!saved || saved.synced) return true;
  const row = normalizeSetting(saved);
  const { error } = await supabase
    .from("family_settings")
    .update({
      meal_mode_stage: row.stage,
      daily_limit_minutes: row.dailyLimitMinutes,
      salah_pause: row.salahPause,
      district: row.district,
    })
    .eq("parent_id", parentId)
    .select("parent_id")
    .single();
  if (error) return false;
  await mutateRow<FamilySetting>("familySettings", parentId, (current) =>
    current?.updatedAt === row.updatedAt ? { ...current, synced: true } : (current ?? row),
  );
  changed();
  return true;
}

import { supabase } from "@/integrations/supabase/client";
import { getAllRows, mutateRow } from "@/lib/local-db";
import { mergeUsage, usageKey, type UsageRow } from "@/lib/healthy-use/rules";
import { localDay } from "@/features/lessons/today";
import { requestProgressSync } from "./progress-store";
import { useEffect, useState } from "react";
const listeners = new Set<() => void>();
export function subscribeUsage(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
const changed = () => {
  for (const fn of listeners) fn();
};
export const getUsage = () => getAllRows<UsageRow>("usage");
let device: Promise<string> | undefined;
export function deviceId(): Promise<string> {
  device ??= mutateRow<{ key: string; id: string }>(
    "device",
    "id",
    (r) => r ?? { key: "id", id: crypto.randomUUID() },
  ).then((r) => r.id);
  return device;
}
export async function addUsage(childId: string, day: string, seconds: number, extra = 0) {
  const id = await deviceId();
  const key = usageKey(childId, day, id);
  await mutateRow<UsageRow>("usage", key, (r) => ({
    ...r,
    key,
    childId,
    localDay: day,
    deviceId: id,
    activeSeconds: (r?.activeSeconds ?? 0) + seconds,
    extensionMinutes: (r?.extensionMinutes ?? 0) + extra,
    synced: false,
    updatedAt: Date.now(),
  }));
  changed();
  requestProgressSync();
}
export const extendToday = (childId: string) => addUsage(childId, localDay(new Date()), 0, 10);
export function useUsage() {
  const [rows, setRows] = useState<UsageRow[]>();
  useEffect(() => {
    let alive = true;
    const read = () => {
      void getUsage().then((r) => {
        if (alive) setRows(r);
      });
    };
    read();
    const off = subscribeUsage(read);
    return () => {
      alive = false;
      off();
    };
  }, []);
  return rows;
}
async function mergeRemote(
  data: {
    child_id: string;
    local_day: string;
    device_id: string;
    active_seconds: number;
    extension_minutes: number;
    updated_at: string;
  }[],
) {
  for (const r of data) {
    const key = usageKey(r.child_id, r.local_day, r.device_id);
    await mutateRow<UsageRow>("usage", key, (local) =>
      mergeUsage(local, {
        key,
        childId: r.child_id,
        localDay: r.local_day,
        deviceId: r.device_id,
        activeSeconds: r.active_seconds,
        extensionMinutes: r.extension_minutes,
        synced: true,
        updatedAt: Date.parse(r.updated_at),
      }),
    );
  }
  changed();
}
export async function refreshUsage(childIds: ReadonlySet<string>): Promise<boolean> {
  // Paginate: families can accumulate more than the API's 1000-row default.
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase
      .from("child_daily_usage")
      .select("child_id,local_day,device_id,active_seconds,extension_minutes,updated_at")
      .order("id")
      .range(offset, offset + 499);
    if (error) return false;
    await mergeRemote(data.filter((r) => childIds.has(r.child_id)));
    if (data.length < 500) return true;
  }
}
export async function syncUsage(childIds: ReadonlySet<string>): Promise<boolean> {
  const rows = (await getUsage()).filter((r) => childIds.has(r.childId) && !r.synced);
  for (let i = 0; i < rows.length; i += 100) {
    const { data, error } = await supabase
      .from("child_daily_usage")
      .upsert(
        rows
          .slice(i, i + 100)
          .map((r) => ({
            child_id: r.childId,
            local_day: r.localDay,
            device_id: r.deviceId,
            active_seconds: Math.ceil(r.activeSeconds),
            extension_minutes: r.extensionMinutes,
          })),
        { onConflict: "child_id,local_day,device_id" },
      )
      .select("child_id,local_day,device_id,active_seconds,extension_minutes,updated_at");
    if (error) return false;
    await mergeRemote(data);
  }
  return refreshUsage(childIds);
}

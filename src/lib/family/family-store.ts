import { supabase } from "@/integrations/supabase/client";
import { localDay } from "@/features/lessons/today";
import { deleteRows, getAllRows, mutateRow, putRows, replaceRows } from "@/lib/local-db";
import { isNetworkError, withTimeout } from "@/lib/net";

import { clearActiveChild, getActiveChildId } from "./active-child";
import {
  canAddChild,
  cleanNickname,
  isNicknameValid,
  keepUnsentPick,
  toChild,
  type Child,
  type ChildInput,
} from "./child-rules";

/**
 * The family this device remembers. Profiles are kept in IndexedDB so children can pick
 * theirs without a login or internet; only the parent's own actions talk to Supabase.
 */
export interface FamilyState {
  ready: boolean;
  children: Child[];
}

export type SaveResult =
  { ok: true } | { ok: false; reason: "offline" | "signed-out" | "limit" | "invalid" | "failed" };

const CHILD_COLUMNS = "id, nickname, age_band, color, created_at, today_lesson_id, today_lesson_day";
const SERVER_STATE: FamilyState = { ready: false, children: [] };
/** A request that hangs ("connected" with no real internet) is given up after this long. */
const FAMILY_TIMEOUT_MS = 15_000;

/** A parent's action that needs Supabase: a hang or a lost connection reads as "offline". */
async function overNetwork(work: () => Promise<SaveResult>): Promise<SaveResult> {
  try {
    return await withTimeout(work(), FAMILY_TIMEOUT_MS, "family");
  } catch (error) {
    return { ok: false, reason: isNetworkError(error) ? "offline" : "failed" };
  }
}

let state: FamilyState = SERVER_STATE;
const listeners = new Set<() => void>();

function setChildren(children: Child[]): void {
  state = {
    ready: true,
    children: [...children].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  };
  for (const listener of listeners) listener();
}

export const familyStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getState: (): FamilyState => state,
  getServerState: (): FamilyState => SERVER_STATE,
};

let loading: Promise<void> | undefined;

/** Reads the saved profiles from the device. Safe to call many times. */
export function loadFamily(): Promise<void> {
  loading ??= getAllRows<Child>("children")
    .then((rows) => setChildren(rows))
    .catch(() => setChildren(state.children));
  return loading;
}

async function signedInParentId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

/** Fetches the parent's children once and saves them on the device. */
export async function refreshFamily(): Promise<void> {
  await loadFamily();
  if (!navigator.onLine) return;
  // Without an answer the family saved on the device simply stays as it is.
  await withTimeout(fetchFamily(), FAMILY_TIMEOUT_MS, "family").catch(() => {});
}

async function fetchFamily(): Promise<void> {
  const parentId = await signedInParentId();
  if (!parentId) return;
  const { data, error } = await supabase.from("children").select(CHILD_COLUMNS).order("created_at");
  if (error) return;
  const children = data.map((row) => {
    const remote = toChild(row);
    return keepUnsentPick(
      state.children.find((child) => child.id === remote.id),
      remote,
    );
  });
  setChildren(children);
  await replaceRows("children", children).catch(() => {});
  const { refreshMeals } = await import("@/lib/progress/meal-store");
  const { refreshMealSetting } = await import("./meal-settings");
  await refreshMeals(new Set(children.map((child) => child.id)));
  await refreshMealSetting(parentId);
  const { refreshUsage } = await import("@/lib/progress/usage-store");
  await refreshUsage(new Set(children.map(child => child.id)));
}

function failure(code: string | undefined, message: string): SaveResult {
  if (isNetworkError({ message })) return { ok: false, reason: "offline" };
  if (code === "23514" && message.includes("children_limit_reached"))
    return { ok: false, reason: "limit" };
  return { ok: false, reason: "failed" };
}

export async function addChild(input: ChildInput): Promise<SaveResult> {
  if (!isNicknameValid(input.nickname)) return { ok: false, reason: "invalid" };
  if (!canAddChild(state.children.length)) return { ok: false, reason: "limit" };
  if (!navigator.onLine) return { ok: false, reason: "offline" };
  return overNetwork(() => insertChild(input));
}

async function insertChild(input: ChildInput): Promise<SaveResult> {
  const parentId = await signedInParentId();
  if (!parentId) return { ok: false, reason: "signed-out" };

  const { data, error } = await supabase
    .from("children")
    .insert({
      parent_id: parentId,
      nickname: cleanNickname(input.nickname),
      age_band: input.ageBand,
      color: input.color,
    })
    .select(CHILD_COLUMNS)
    .single();
  if (error) return failure(error.code, error.message);

  const child = toChild(data);
  setChildren([...state.children, child]);
  await putRows("children", [child]).catch(() => {});
  return { ok: true };
}

export async function updateChild(id: string, input: ChildInput): Promise<SaveResult> {
  if (!isNicknameValid(input.nickname)) return { ok: false, reason: "invalid" };
  if (!navigator.onLine) return { ok: false, reason: "offline" };
  return overNetwork(() => saveChild(id, input));
}

async function saveChild(id: string, input: ChildInput): Promise<SaveResult> {
  if (!(await signedInParentId())) return { ok: false, reason: "signed-out" };

  const { data, error } = await supabase
    .from("children")
    .update({
      nickname: cleanNickname(input.nickname),
      age_band: input.ageBand,
      color: input.color,
    })
    .eq("id", id)
    .select(CHILD_COLUMNS)
    .single();
  if (error) return failure(error.code, error.message);

  const child = keepUnsentPick(
    state.children.find((existing) => existing.id === id),
    toChild(data),
  );
  setChildren(state.children.map((existing) => (existing.id === id ? child : existing)));
  await putRows("children", [child]).catch(() => {});
  return { ok: true };
}

export async function deleteChild(id: string): Promise<SaveResult> {
  if (!navigator.onLine) return { ok: false, reason: "offline" };
  const removed = await overNetwork(async () => {
    if (!(await signedInParentId())) return { ok: false, reason: "signed-out" };
    const { error } = await supabase.from("children").delete().eq("id", id);
    return error ? failure(error.code, error.message) : { ok: true };
  });
  if (!removed.ok) return removed;

  setChildren(state.children.filter((child) => child.id !== id));
  if (getActiveChildId() === id) clearActiveChild();
  await deleteRows("children", [id]).catch(() => {});
  // The child's saved lessons leave the device with the profile.
  const progress = await getAllRows<{ key: string; childId: string }>("progress").catch(() => []);
  await deleteRows(
    "progress",
    progress.filter((row) => row.childId === id).map((row) => row.key),
  ).catch(() => {});
  const meals = await getAllRows<{ key: string; childId: string }>("meals");
  await deleteRows(
    "meals",
    meals.filter((row) => row.childId === id).map((row) => row.key),
  );
  const usage = await getAllRows<{key:string;childId:string}>("usage");
  await deleteRows("usage", usage.filter(row=>row.childId===id).map(row=>row.key));
  return { ok: true };
}

/**
 * The parent's choice of today's lesson for one child, or `null` to go back to the automatic
 * pick. Saved on the device first; the shared progress sync sends it later.
 */
export async function setTodaysLesson(childId: string, lessonId: string | null): Promise<boolean> {
  await loadFamily();
  if (!state.children.some((child) => child.id === childId)) return false;
  const now = new Date();
  try {
    const saved = await mutateRow<Child>("children", childId, (row) => {
      const base = row ?? state.children.find((child) => child.id === childId);
      if (!base) throw new Error("child is not on this device");
      return {
        ...base,
        todayLessonId: lessonId,
        todayLessonDay: lessonId ? localDay(now) : null,
        pickSynced: false,
        pickUpdatedAt: Math.max(now.getTime(), (base.pickUpdatedAt ?? 0) + 1),
      };
    });
    setChildren(state.children.map((child) => (child.id === childId ? saved : child)));
  } catch {
    return false;
  }
  const { requestProgressSync } = await import("@/lib/progress/progress-store");
  requestProgressSync();
  return true;
}

/** Sends lesson choices that have not reached Supabase yet. Called by the progress sync only. */
export async function syncLessonPicks(): Promise<boolean> {
  await loadFamily();
  let ok = true;
  for (const child of state.children.filter((entry) => entry.pickSynced === false)) {
    const { error } = await supabase
      .from("children")
      .update({
        today_lesson_id: child.todayLessonId ?? null,
        today_lesson_day: child.todayLessonId ? (child.todayLessonDay ?? null) : null,
      })
      .eq("id", child.id);
    if (error) {
      ok = false;
      continue;
    }
    const saved = await mutateRow<Child>("children", child.id, (row) => {
      const current = row ?? child;
      // A newer choice made meanwhile stays unsent.
      return current.pickUpdatedAt === child.pickUpdatedAt
        ? { ...current, pickSynced: true }
        : current;
    });
    setChildren(state.children.map((entry) => (entry.id === child.id ? saved : entry)));
  }
  return ok;
}

/** Forgets the family on this device, used when the parent signs out. */
export async function clearFamilyFromDevice(): Promise<void> {
  clearActiveChild();
  setChildren([]);
  await replaceRows("children", []).catch(() => {});
  await replaceRows("progress", []).catch(() => {});
  await replaceRows("meals", []).catch(() => {});
  await replaceRows("familySettings", []).catch(() => {});
  await replaceRows("usage", []).catch(() => {});
}

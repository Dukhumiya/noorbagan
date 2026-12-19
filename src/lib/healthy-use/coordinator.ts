import { getActiveChildId } from "@/lib/family/active-child";
import {
  defaultSetting,
  readMealSetting,
  subscribeSettings,
  type FamilySetting,
} from "@/lib/family/meal-settings";
import { addUsage, getUsage, subscribeUsage } from "@/lib/progress/usage-store";
import { activePrayer, type PrayerName } from "./prayers";
import {
  atDailyLimit,
  childBlock,
  countsTime,
  splitUsage,
  type ChildBlock,
  type UsageRow,
} from "./rules";
interface HealthState {
  ready: boolean;
  block: ChildBlock;
  prayer: PrayerName | undefined;
  childId: string | undefined;
}
const initial: HealthState = { ready: false, block: null, prayer: undefined, childId: undefined };
let state = initial;
let setting: FamilySetting | typeof defaultSetting = defaultSetting;
let rows: UsageRow[] = [];
let path = "";
let admitted: string | undefined;
let rest = false;
let completed = false;
let initialized = false;
let last = 0;
let monotonic = 0;
let wasCounting = false;
let countedChild: string | undefined;
let work: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();
function changed() {
  for (const fn of listeners) fn();
}
function publish() {
  const childId = getActiveChildId() ?? undefined;
  const prayer = activePrayer(new Date(), setting.district, setting.salahPause);
  const limited = childId
    ? atDailyLimit(rows, childId, new Date(), setting.dailyLimitMinutes)
    : false;
  if (!initialized) return;
  if (!limited && !prayer && !completed && (path === "/meal" || path.startsWith("/lesson/")))
    admitted = path;
  const block = childBlock(limited, !!prayer, admitted === path && admitted !== undefined);
  state = { ready: true, block, prayer, childId };
  changed();
}
export const healthStore = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  getState: () => state,
  getServerState: () => initial,
};
let loading: Promise<void> | undefined;
export async function loadHealth() {
  loading ??= Promise.all([getUsage(), readMealSetting()])
    .then(([r, s]) => {
      rows = r;
      setting = s ?? defaultSetting;
      initialized = true;
      publish();
    })
    .finally(() => {
      loading = undefined;
    });
  await loading;
}
/** Called before a route can mount a player. A blocked URL never gets protection. */
export async function admitActivity(nextPath: string) {
  await checkpoint();
  admitted = undefined;
  rest = false;
  completed = false;
  path = nextPath;
  await loadHealth();
  if (!state.block) admitted = nextPath;
  publish();
  resetClock();
}
function resetClock() {
  last = Date.now();
  monotonic = performance.now();
  countedChild = getActiveChildId() ?? undefined;
  wasCounting =
    state.ready && countsTime(path, document.visibilityState === "visible", !!state.block, rest);
}
/** Queued writes preserve time when navigation/visibility changes race a periodic tick. */
export function checkpoint(): Promise<void> {
  const now = Date.now();
  const elapsed = Math.max(0, performance.now() - monotonic);
  const from = now - elapsed;
  const child = countedChild;
  const count = wasCounting;
  const clockStarted = last > 0;
  last = now;
  monotonic = performance.now();
  if (count && child && clockStarted) {
    work = work.then(async () => {
      for (const part of splitUsage(from, now)) await addUsage(child, part.day, part.seconds);
      rows = await getUsage();
      publish();
    });
  }
  return work;
}
export function setChildPath(nextPath: string) {
  if (path === nextPath) return;
  void checkpoint().then(() => loadHealth());
  path = nextPath;
  completed = false;
  if (admitted !== path) {
    admitted = undefined;
    rest = false;
  }
  publish();
  resetClock();
}
export async function endActivity() {
  await checkpoint();
  admitted = undefined;
  rest = false;
  completed = true;
  await loadHealth();
  resetClock();
  return state.block;
}
export function setMealRest(value: boolean) {
  if (rest === value) return;
  void checkpoint();
  rest = value;
  resetClock();
}
let started = false;
export function startHealth() {
  if (started) return;
  started = true;
  void loadHealth().then(resetClock);
  subscribeUsage(() => {
    void loadHealth();
  });
  subscribeSettings(() => {
    void checkpoint()
      .then(() => loadHealth())
      .then(resetClock);
  });
  const tick = () => {
    if (document.visibilityState !== "visible") return;
    void checkpoint()
      .then(() => loadHealth())
      .then(resetClock);
  };
  window.setInterval(tick, 1000);
  document.addEventListener("visibilitychange", () => {
    void checkpoint()
      .then(() => loadHealth())
      .then(resetClock);
    wasCounting = false;
  });
  window.addEventListener("pagehide", () => {
    void checkpoint();
    wasCounting = false;
  });
}

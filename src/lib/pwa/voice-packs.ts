/**
 * Voice clips kept on the phone for offline play, one pack per game.
 *
 * Only the small core clips are saved at install. A game's pack is saved here, into the
 * "nb-voice" cache the worker reads: quietly in the background on Wi-Fi when a child opens
 * the game, or when the parent asks in the Parent Area. Nothing here ever plays a sound or
 * shows anything to a child, and a clip that is not saved never holds a lesson up.
 */

export interface PackFile {
  url: string;
  bytes: number;
  rev: string;
}
export interface Pack {
  id: string;
  title: string;
  files: PackFile[];
}
export interface PackList {
  version: string;
  packs: Pack[];
}
export type PackState = "saved" | "partial" | "none";
export interface PackStatus {
  state: PackState;
  savedBytes: number;
  totalBytes: number;
}
/** "done": every clip that exists is saved. "paused": it goes on later by itself. */
export type SaveOutcome = "done" | "paused" | "no-space";

const VOICE_CACHE = "nb-voice";
const LIST_URL = "/voice-packs.json";
const REVS_KEY = "nb:voice-revs";
const VERSION_KEY = "nb:voice-version";
const WANTED_KEY = "nb:voice-wanted";
const VOICE_PATH = "/audio/voice/";

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Without storage a changed clip is simply fetched again later.
  }
}

const readRevs = () => readJson<Record<string, string>>(REVS_KEY, {});
const readWanted = () => readJson<string[]>(WANTED_KEY, []);

function setWanted(id: string, wanted: boolean): void {
  const ids = readWanted().filter((entry) => entry !== id);
  writeJson(WANTED_KEY, wanted ? [...ids, id] : ids);
}

let listRequest: Promise<PackList | null> | undefined;

/** The packs of this version of the app, or null when the list cannot be read right now. */
export function loadPacks(fresh = false): Promise<PackList | null> {
  if (fresh) listRequest = undefined;
  listRequest ??= fetch(LIST_URL)
    .then(async (response) => {
      if (!response.ok) return null;
      const list = (await response.json()) as PackList;
      return Array.isArray(list.packs) ? list : null;
    })
    .catch(() => null);
  void listRequest.then((list) => {
    if (!list) listRequest = undefined;
  });
  return listRequest;
}

async function savedUrls(cache: Cache): Promise<Set<string>> {
  const requests = await cache.keys();
  return new Set(requests.map((request) => new URL(request.url).pathname));
}

/** How much of a pack is on the phone, given the clips the cache holds. */
export function statusOf(pack: Pack, saved: ReadonlySet<string>): PackStatus {
  let savedBytes = 0;
  let totalBytes = 0;
  let savedFiles = 0;
  for (const file of pack.files) {
    totalBytes += file.bytes;
    if (!saved.has(file.url)) continue;
    savedBytes += file.bytes;
    savedFiles += 1;
  }
  const state: PackState =
    savedFiles === 0 ? "none" : savedFiles === pack.files.length ? "saved" : "partial";
  return { state, savedBytes, totalBytes };
}

export async function packStatus(id: string): Promise<PackStatus> {
  const pack = (await loadPacks())?.packs.find((entry) => entry.id === id);
  if (!pack || typeof caches === "undefined") return { state: "none", savedBytes: 0, totalBytes: 0 };
  return statusOf(pack, await savedUrls(await caches.open(VOICE_CACHE)));
}

/** A background download is allowed only with internet, no data saver, no mobile data, in view. */
export function allowsQuietSaving(phone: {
  online: boolean;
  saveData: boolean | undefined;
  connectionType: string | undefined;
  hidden: boolean;
}): boolean {
  return phone.online && phone.saveData !== true && phone.connectionType !== "cellular" && !phone.hidden;
}

interface Connection {
  saveData?: boolean;
  type?: string;
}
export function connection(): Connection | undefined {
  return (navigator as Navigator & { connection?: Connection }).connection;
}

function quietNow(): boolean {
  const link = connection();
  return allowsQuietSaving({
    online: navigator.onLine,
    saveData: link?.saveData,
    connectionType: link?.type,
    hidden: document.visibilityState === "hidden",
  });
}

function whenIdle(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window.requestIdleCallback === "function")
      window.requestIdleCallback(() => resolve(), { timeout: 5000 });
    else window.setTimeout(resolve, 2000);
  });
}

function isOutOfSpace(error: unknown): boolean {
  return (error as { name?: unknown } | null)?.name === "QuotaExceededError";
}

interface SaveOptions {
  /** Background saving: pauses between clips and stops on mobile data, data saver or when hidden. */
  quiet?: boolean;
}

let queue: Promise<unknown> = Promise.resolve();
const paused = new Map<string, SaveOptions>();
let waitingForInternet = false;

function resumeLater(id: string, options: SaveOptions): void {
  paused.set(id, options);
  if (waitingForInternet) return;
  waitingForInternet = true;
  window.addEventListener(
    "online",
    () => {
      waitingForInternet = false;
      const again = [...paused];
      paused.clear();
      for (const [packId, packOptions] of again) void savePack(packId, undefined, packOptions);
    },
    { once: true },
  );
}

/** Saves one pack, clip by clip. Packs never download side by side: a second one waits. */
export function savePack(
  id: string,
  onProgress?: (status: PackStatus) => void,
  options: SaveOptions = {},
): Promise<SaveOutcome> {
  const run = queue.then(() => saveNow(id, onProgress, options));
  queue = run.catch(() => {});
  return run;
}

async function saveNow(
  id: string,
  onProgress: ((status: PackStatus) => void) | undefined,
  options: SaveOptions,
): Promise<SaveOutcome> {
  const pack = (await loadPacks())?.packs.find((entry) => entry.id === id);
  if (!pack || typeof caches === "undefined") return "paused";
  setWanted(id, true);
  const cache = await caches.open(VOICE_CACHE);
  const saved = await savedUrls(cache);
  for (const file of pack.files) {
    if (saved.has(file.url)) continue;
    if (!navigator.onLine) {
      resumeLater(id, options);
      return "paused";
    }
    if (options.quiet) {
      // The next visit on Wi-Fi goes on from here (refreshChanged).
      if (!quietNow()) return "paused";
      await whenIdle();
    }
    try {
      // A plain request: the whole clip, never a part of it.
      const response = await fetch(file.url);
      if (response.status !== 200) continue;
      await cache.put(file.url, response);
      writeJson(REVS_KEY, { ...readRevs(), [file.url]: file.rev });
      saved.add(file.url);
    } catch (error) {
      if (isOutOfSpace(error)) return "no-space";
      resumeLater(id, options);
      return "paused";
    }
    onProgress?.(statusOf(pack, saved));
  }
  return "done";
}

/** Takes a pack's clips off the phone. Works without internet. */
export async function removePack(id: string): Promise<void> {
  setWanted(id, false);
  paused.delete(id);
  const pack = (await loadPacks())?.packs.find((entry) => entry.id === id);
  if (!pack || typeof caches === "undefined") return;
  const cache = await caches.open(VOICE_CACHE);
  const revs = readRevs();
  for (const file of pack.files) {
    await cache.delete(file.url);
    delete revs[file.url];
  }
  writeJson(REVS_KEY, revs);
}

/**
 * On app open, with internet: a saved clip whose recording changed (a teacher's recording
 * replacing a generated one) is dropped and fetched again, and a pack that was only
 * partly saved goes on quietly.
 */
export async function refreshChanged(): Promise<void> {
  if (typeof caches === "undefined" || !navigator.onLine) return;
  const list = await loadPacks(true);
  if (!list) return;
  const cache = await caches.open(VOICE_CACHE);
  const current = new Map<string, string>();
  for (const pack of list.packs) for (const file of pack.files) current.set(file.url, file.rev);

  const revs = readRevs();
  const sameVersion = readJson<string | null>(VERSION_KEY, null) === list.version;
  for (const url of await savedUrls(cache)) {
    if (!url.startsWith(VOICE_PATH)) continue;
    const rev = current.get(url);
    const known = revs[url];
    // A clip kept while it played has no rev yet: it is current only if nothing changed since.
    const fresh = known === undefined ? sameVersion : known === rev;
    if (fresh && rev !== undefined) revs[url] = rev;
    if (fresh) continue;
    await cache.delete(url);
    delete revs[url];
  }
  writeJson(REVS_KEY, revs);
  writeJson(VERSION_KEY, list.version);

  const saved = await savedUrls(cache);
  const wanted = new Set(readWanted());
  for (const pack of list.packs)
    if (wanted.has(pack.id) && statusOf(pack, saved).state !== "saved")
      void savePack(pack.id, undefined, { quiet: true });
}

/** The packs a lesson speaks from: its own clips, and the shared duas it recites. */
export function packsForLesson(list: PackList, lesson: unknown): string[] {
  const text = JSON.stringify(lesson);
  return list.packs
    .filter((pack) =>
      pack.files.some((file) => {
        const voiceId = file.url.slice(VOICE_PATH.length, -".mp3".length);
        const duaId = voiceId.startsWith("duas/") ? voiceId.slice("duas/".length) : null;
        return text.includes(`"${voiceId}"`) || (duaId !== null && text.includes(`"dua":"${duaId}"`));
      }),
    )
    .map((pack) => pack.id);
}

async function workerIsActive(): Promise<boolean> {
  if (!("serviceWorker" in navigator)) return false;
  const registration = await navigator.serviceWorker.getRegistration().catch(() => undefined);
  return Boolean(registration?.active);
}

/** A child opened a game: save its clips in the background, only when that costs nothing. */
export async function saveLessonPacksQuietly(lesson: unknown): Promise<void> {
  if (typeof caches === "undefined" || !quietNow() || !(await workerIsActive())) return;
  const list = await loadPacks();
  if (!list) return;
  for (const id of packsForLesson(list, lesson)) void savePack(id, undefined, { quiet: true });
}

/**
 * Keeps a clip that has just been played. The player asks for clips in parts, which the
 * worker never stores, so the whole clip is fetched once here (usually from the browser's
 * own short-term copy).
 */
export async function keepPlayedClip(url: string): Promise<void> {
  try {
    if (typeof caches === "undefined" || !url.startsWith(VOICE_PATH) || !navigator.onLine) return;
    if (!navigator.serviceWorker?.controller) return;
    const cache = await caches.open(VOICE_CACHE);
    if (await cache.match(url)) return;
    const response = await fetch(url);
    if (response.status === 200) await cache.put(url, response);
  } catch {
    // An extra only: the clip still plays from the network.
  }
}

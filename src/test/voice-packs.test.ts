import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { buildVoicePacks } from "../../scripts/vite-voice-packs";
import {
  allowsQuietSaving,
  packsForLesson,
  packStatus,
  refreshChanged,
  removePack,
  savePack,
  statusOf,
  type PackList,
} from "@/lib/pwa/voice-packs";

function voiceFolder(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), "voice-"));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(dir, path, ".."), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
}

describe("the pack list made at build time", () => {
  const files = {
    "wudu-drop/a.mp3": "aaaa",
    "wudu-drop/b.mp3": "bb",
    "arabic-prep/harakat-1/card-1.mp3": "h1",
    "arabic-prep/joining-1/card-1.mp3": "j1",
    "duas/takbir.mp3": "t",
    "common/praise-1.mp3": "p",
    "dev/sample-1.mp3": "d",
    "sample/hello.mp3": "s",
    "healthy-use-break.mp3": "core",
    "ARABIC-REVIEW.md": "notes",
    "wudu-drop/notes.md": "notes",
  };
  const title = (id: string) => `নাম-${id}`;

  it("makes one pack per game folder and keeps the arabic-prep lessons together", () => {
    const list = buildVoicePacks(voiceFolder(files), title);
    expect(list.packs.map((pack) => pack.id)).toEqual(["arabic-prep", "duas", "sample", "wudu-drop"]);
    expect(list.packs[0]?.files.map((file) => file.url)).toEqual([
      "/audio/voice/arabic-prep/harakat-1/card-1.mp3",
      "/audio/voice/arabic-prep/joining-1/card-1.mp3",
    ]);
    expect(list.packs[2]).toMatchObject({
      title: "নাম-sample",
      files: [{ url: "/audio/voice/sample/hello.mp3", bytes: 1 }],
    });
    expect(list.packs[3]).toMatchObject({ title: "নাম-wudu-drop" });
    expect(list.packs[3]?.files.map((file) => [file.url, file.bytes])).toEqual([
      ["/audio/voice/wudu-drop/a.mp3", 4],
      ["/audio/voice/wudu-drop/b.mp3", 2],
    ]);
  });

  it("leaves out dev, common, core clips and files that are not mp3", () => {
    const urls = buildVoicePacks(voiceFolder(files), title).packs.flatMap((pack) =>
      pack.files.map((file) => file.url),
    );
    expect(urls.some((url) => /\/(dev|common)\/|healthy-use|\.md$/.test(url))).toBe(false);
  });

  it("gives a re-recorded clip a new rev and the list a new version", () => {
    const before = buildVoicePacks(voiceFolder(files), title);
    const again = buildVoicePacks(voiceFolder(files), title);
    const after = buildVoicePacks(voiceFolder({ ...files, "duas/takbir.mp3": "T" }), title);
    const rev = (list: PackList, url: string) =>
      list.packs.flatMap((pack) => pack.files).find((file) => file.url === url)?.rev;
    expect(again).toEqual(before);
    expect(rev(after, "/audio/voice/duas/takbir.mp3")).not.toBe(rev(before, "/audio/voice/duas/takbir.mp3"));
    expect(rev(after, "/audio/voice/wudu-drop/a.mp3")).toBe(rev(before, "/audio/voice/wudu-drop/a.mp3"));
    expect(after.version).not.toBe(before.version);
  });
});

/** A stand-in for the browser's Cache Storage and network. */
const world = vi.hoisted(() => ({
  list: null as unknown,
  cache: new Map<string, string>(),
  server: new Map<string, string>(),
  fetched: [] as string[],
}));

const A = "/audio/voice/wudu-drop/a.mp3";
const B = "/audio/voice/wudu-drop/b.mp3";
const T = "/audio/voice/duas/takbir.mp3";
const S = "/audio/voice/sample/hello.mp3";
const listOf = (revs: Record<string, string>, version: string): PackList => ({
  version,
  packs: [
    {
      id: "wudu-drop",
      title: "অজু",
      files: [
        { url: A, bytes: 40, rev: revs[A] ?? "a1" },
        { url: B, bytes: 60, rev: revs[B] ?? "b1" },
      ],
    },
    { id: "duas", title: "দোয়া", files: [{ url: T, bytes: 10, rev: revs[T] ?? "t1" }] },
    { id: "sample", title: "নমুনা পাঠ", files: [{ url: S, bytes: 5, rev: "s1" }] },
  ],
});

beforeEach(() => {
  world.cache.clear();
  world.server.clear();
  world.fetched.length = 0;
  window.localStorage.clear();
  for (const url of [A, B, T]) world.server.set(url, `clip ${url}`);
  world.list = listOf({}, "v1");
  const cache = {
    keys: async () => [...world.cache.keys()].map((url) => ({ url: `https://app.test${url}` })),
    match: async (url: string) => (world.cache.has(url) ? {} : undefined),
    put: async (url: string, response: { body: string }) => void world.cache.set(url, response.body),
    delete: async (url: string) => world.cache.delete(url),
  };
  vi.stubGlobal("caches", { open: async () => cache });
  vi.stubGlobal("fetch", async (url: string) => {
    if (url === "/voice-packs.json") return { ok: true, status: 200, json: async () => world.list };
    world.fetched.push(url);
    const body = world.server.get(url);
    return body === undefined ? { ok: false, status: 404 } : { ok: true, status: 200, body };
  });
});

describe("clips kept on the phone", () => {
  it("reports none, partial and saved with the bytes kept", async () => {
    await refreshChanged();
    expect(await packStatus("wudu-drop")).toEqual({ state: "none", savedBytes: 0, totalBytes: 100 });
    world.cache.set(A, "x");
    expect(await packStatus("wudu-drop")).toEqual({ state: "partial", savedBytes: 40, totalBytes: 100 });
    world.cache.set(B, "x");
    expect(await packStatus("wudu-drop")).toEqual({ state: "saved", savedBytes: 100, totalBytes: 100 });
    expect(statusOf(listOf({}, "v1").packs[1]!, new Set([A]))).toMatchObject({ state: "none" });
  });

  it("saves a pack clip by clip, skips a missing clip and removes the pack again", async () => {
    await refreshChanged();
    world.server.delete(B);
    const steps: string[] = [];
    expect(await savePack("wudu-drop", (status) => steps.push(status.state))).toBe("done");
    expect([...world.cache.keys()]).toEqual([A]);
    expect(steps).toEqual(["partial"]);
    await removePack("wudu-drop");
    expect(world.cache.size).toBe(0);
  });

  it("replaces a saved clip whose recording changed, and only that one", async () => {
    await refreshChanged();
    await savePack("wudu-drop");
    await savePack("duas");
    world.fetched.length = 0;

    // A teacher's recording arrives under the same name.
    world.server.set(T, "teacher's recording");
    world.list = listOf({ [T]: "t2" }, "v2");
    await refreshChanged();
    // The background save pauses about two seconds before each clip.
    await vi.waitFor(() => expect(world.cache.get(T)).toBe("teacher's recording"), { timeout: 4000 });
    expect(world.fetched).toEqual([T]);
    expect(world.cache.get(A)).toBe(`clip ${A}`);
  });

  it("drops a clip that was only kept while playing once the recordings change", async () => {
    await refreshChanged();
    world.cache.set(A, "played copy");
    await refreshChanged();
    expect(world.cache.has(A)).toBe(true);
    world.list = listOf({ [A]: "a2" }, "v2");
    await refreshChanged();
    expect(world.cache.has(A)).toBe(false);
    expect(world.fetched).toEqual([]);
  });
});

describe("saving in the background", () => {
  const wifi = { online: true, saveData: false, connectionType: "wifi", hidden: false };
  it("is allowed on Wi-Fi or an unknown connection only", () => {
    expect(allowsQuietSaving(wifi)).toBe(true);
    expect(allowsQuietSaving({ ...wifi, connectionType: undefined, saveData: undefined })).toBe(true);
    expect(allowsQuietSaving({ ...wifi, connectionType: "cellular" })).toBe(false);
    expect(allowsQuietSaving({ ...wifi, saveData: true })).toBe(false);
    expect(allowsQuietSaving({ ...wifi, online: false })).toBe(false);
    expect(allowsQuietSaving({ ...wifi, hidden: true })).toBe(false);
  });

  it("finds a lesson's own pack and the duas it recites", () => {
    const list = listOf({}, "v1");
    expect(packsForLesson(list, { steps: [{ voice: "wudu-drop/a" }] })).toEqual(["wudu-drop"]);
    expect(packsForLesson(list, { steps: [{ type: "recite", parts: [{ dua: "takbir" }] }] })).toEqual(["duas"]);
    expect(packsForLesson(list, { steps: [{ voice: "sample/hello" }] })).toEqual(["sample"]);
  });
});

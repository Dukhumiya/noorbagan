/**
 * Builds the list of voice packs (one per game) from public/audio/voice and hands it to
 * the app as /voice-packs.json: emitted into the client build, and served in dev.
 * The app saves a pack for offline play from this list (src/lib/pwa/voice-packs.ts).
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import type { Plugin } from "vite";

export interface VoicePackFile {
  url: string;
  bytes: number;
  /** Changes when the clip's bytes change, so a re-recorded clip replaces a saved one. */
  rev: string;
}
export interface VoicePack {
  id: string;
  title: string;
  files: VoicePackFile[];
}
export interface VoicePackList {
  version: string;
  packs: VoicePack[];
}

/** Folders that are not a game's pack: development clips, and core clips that are precached. */
const NOT_A_PACK = new Set(["dev", "sample", "common"]);
const short = (hash: ReturnType<typeof createHash>) => hash.digest("hex").slice(0, 12);

function clipsUnder(dir: string, urlPath: string): VoicePackFile[] {
  const files: VoicePackFile[] = [];
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) files.push(...clipsUnder(path, `${urlPath}/${name}`));
    else if (name.endsWith(".mp3")) {
      const content = readFileSync(path);
      files.push({
        url: `${urlPath}/${name}`,
        bytes: content.byteLength,
        rev: short(createHash("sha256").update(`${content.byteLength}:`).update(content)),
      });
    }
  }
  return files;
}

/** One pack per top-level folder; sub-folders (the arabic-prep lessons) belong to their folder. */
export function buildVoicePacks(voiceDir: string, titleOf: (id: string) => string): VoicePackList {
  const packs: VoicePack[] = [];
  if (existsSync(voiceDir))
    for (const id of readdirSync(voiceDir).sort()) {
      if (NOT_A_PACK.has(id) || !statSync(join(voiceDir, id)).isDirectory()) continue;
      const files = clipsUnder(join(voiceDir, id), `/audio/voice/${id}`);
      if (files.length > 0) packs.push({ id, title: titleOf(id), files });
    }
  const all = createHash("sha256");
  for (const pack of packs) for (const file of pack.files) all.update(`${file.url}:${file.rev};`);
  return { version: short(all), packs };
}

/** Pack names come from the content: a game's title, a pack title, or its first lesson. */
export function packTitles(root: string): (id: string) => string {
  const games = JSON.parse(readFileSync(join(root, "src/content/games.json"), "utf8")) as {
    titles?: Record<string, string>;
    pack_titles?: Record<string, string>;
  };
  return (id) => {
    const named = games.titles?.[id] ?? games.pack_titles?.[id];
    if (named) return named;
    const lessons = join(root, "src/content/lessons", id);
    if (existsSync(lessons))
      for (const file of readdirSync(lessons).sort()) {
        if (!file.endsWith(".json")) continue;
        const lesson = JSON.parse(readFileSync(join(lessons, file), "utf8")) as { title_bn?: string };
        if (lesson.title_bn) return lesson.title_bn;
      }
    return id;
  };
}

export function voicePacks(): Plugin {
  let root = process.cwd();
  const list = () =>
    JSON.stringify(buildVoicePacks(join(root, "public/audio/voice"), packTitles(root)));
  return {
    name: "noor-bagan:voice-packs",
    configResolved(config) {
      root = config.root;
    },
    configureServer(server) {
      server.middlewares.use("/voice-packs.json", (_request, response) => {
        response.setHeader("Content-Type", "application/json; charset=utf-8");
        response.setHeader("Cache-Control", "no-cache");
        response.end(list());
      });
    },
    generateBundle() {
      if (this.environment.name !== "client") return;
      this.emitFile({ type: "asset", fileName: "voice-packs.json", source: list() });
    },
  };
}

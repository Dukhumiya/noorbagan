/**
 * Generates the voice clips with Lovable's voice-over (Gemini TTS) and saves them as
 * public/audio/voice/<id>.mp3. The running app never calls a speech service.
 *
 *   bun scripts/voice-generate.ts step1          the home, feedback and healthy-use clips
 *   bun scripts/voice-generate.ts all            every clip
 *   bun scripts/voice-generate.ts arabic         the Arabic clips (Arabic voice only, unreviewed)
 *   bun scripts/voice-generate.ts common/home-   only ids that start with this
 *
 * Resumable: scripts/voice-manifest.json keeps a fingerprint of (speak + voice + style)
 * per clip, and a clip whose file and fingerprint match is kept.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { isStepOneLine, lineVoice, type VoiceLine } from "../src/lib/audio/voice-lines";

import { loadVoiceLines } from "./voice-lines";

const MODEL = "google/gemini-3.8-flash-tts";
const root = join(import.meta.dir, "..");
// Separate staging folders let independent batches finish without racing on the manifest.
const outputRoot = process.env["VOICE_OUTPUT_ROOT"] ?? root;
const manifestPath = join(outputRoot, "scripts/voice-manifest.json");
const tmp = "/tmp/voice-gen";

interface ManifestEntry {
  fingerprint: string;
  voice: string;
  role: string;
  text: string;
  speak: string;
  /** Arabic clips only: made by the Arabic voice and not yet checked by a teacher. */
  source?: "generated";
  reviewed?: false;
}
type Manifest = Record<string, ManifestEntry>;

const manifest: Manifest = existsSync(manifestPath)
  ? (JSON.parse(readFileSync(manifestPath, "utf8")) as Manifest)
  : {};
const saveManifest = () => {
  const sorted = Object.fromEntries(
    Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)),
  );
  mkdirSync(dirname(manifestPath), { recursive: true });
  writeFileSync(manifestPath, `${JSON.stringify(sorted, null, 2)}\n`);
};

const fingerprint = (speak: string, voice: string, style: string) =>
  createHash("sha256").update(`${speak}\n${voice}\n${style}`).digest("hex").slice(0, 16);

const ffmpeg = (args: string[]) =>
  spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-y", ...args], { encoding: "utf8" });

/**
 * Mono mp3 with only 150 ms of silence at each end and the same loudness for every voice:
 * the trimmed speech is measured first, then one fixed gain brings it to TARGET_LUFS.
 */
const TARGET_LUFS = -18;
function toMp3(raw: string, out: string): string | undefined {
  const trim = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.15";
  const trimmed = `${trim},areverse,${trim},areverse`;
  const measure = ffmpeg([
    "-i",
    raw,
    "-af",
    `${trimmed},ebur128=framelog=quiet`,
    "-f",
    "null",
    "-",
  ]);
  const found = [...measure.stderr.matchAll(/I:\s+(-?[0-9.]+) LUFS/g)].at(-1)?.[1];
  if (measure.status !== 0 || found === undefined) return measure.stderr || "loudness not measured";
  const gain = Math.max(-12, Math.min(12, TARGET_LUFS - Number(found)));
  const cut = ffmpeg([
    "-loglevel",
    "error",
    "-i",
    raw,
    "-af",
    `${trimmed},volume=${gain.toFixed(2)}dB,alimiter=limit=0.89`,
    "-ac",
    "1",
    "-ar",
    "44100",
    "-codec:a",
    "libmp3lame",
    "-b:a",
    "64k",
    out,
  ]);
  return cut.status === 0 ? undefined : cut.stderr;
}

function render(line: VoiceLine): "kept" | "made" | "failed" {
  // The rule that matters most: a Bangla voice never reads Arabic, and the Arabic voice
  // never reads Bangla.
  const hasArabic = /[\u0600-\u06FF]/.test(line.speak);
  const hasBangla = /[\u0980-\u09FF]/.test(line.speak);
  if (line.kind === "tts" && hasArabic)
    throw new Error(`${line.id}: a Bangla voice never reads Arabic`);
  if (line.kind === "arabic" && (hasBangla || !hasArabic))
    throw new Error(`${line.id}: the Arabic voice reads Arabic only`);
  const { voice, style, speaker } = lineVoice(line);
  const print = fingerprint(line.speak, voice, style);
  const out = join(outputRoot, "public/audio/voice", `${line.id}.mp3`);
  const existing = join(root, "public/audio/voice", `${line.id}.mp3`);
  const originalManifest = JSON.parse(
    readFileSync(join(root, "scripts/voice-manifest.json"), "utf8"),
  ) as Manifest;
  if (originalManifest[line.id]?.fingerprint === print && existsSync(existing)) return "kept";
  // A clip that is on disk without a manifest entry is a person's recording: never replace it.
  if (line.kind === "arabic" && existsSync(existing) && !originalManifest[line.id]) return "kept";
  if (manifest[line.id]?.fingerprint === print && existsSync(out)) return "kept";

  const raw = join(tmp, `${line.id.replace(/\//g, "__")}.wav`);
  // VOICE_REUSE_RAW=1 re-cuts a clip from the audio already rendered, without a new render.
  if (!(process.env["VOICE_REUSE_RAW"] === "1" && existsSync(raw))) {
    rmSync(raw, { force: true });
    const made = spawnSync(
      "lovable",
      [
        "audio",
        "generate",
        "--model",
        MODEL,
        "--prompt",
        line.speak,
        "--set",
        `speech_style=${style}`,
        "--set",
        `generationConfig=${JSON.stringify({ speechConfig: { voiceConfig: { voice } } })}`,
        "--out",
        raw,
      ],
      { stdio: "inherit" },
    );
    if (made.status !== 0 || !existsSync(raw)) {
      console.error(`FAILED ${line.id}: generation did not produce a clip`);
      return "failed";
    }
  }

  mkdirSync(dirname(out), { recursive: true });
  const error = toMp3(raw, out);
  if (error) {
    console.error(`FAILED ${line.id} (ffmpeg): ${error}`);
    return "failed";
  }
  manifest[line.id] = {
    fingerprint: print,
    voice,
    role: speaker,
    text: line.text,
    speak: line.speak,
    ...(line.kind === "arabic" ? { source: "generated" as const, reviewed: false as const } : {}),
  };
  saveManifest();
  return "made";
}

const which = process.argv[2] ?? "step1";
const shard = Number(process.env["VOICE_SHARD"] ?? "0");
const shards = Number(process.env["VOICE_SHARDS"] ?? "1");
if (
  !Number.isInteger(shard) ||
  !Number.isInteger(shards) ||
  shards < 1 ||
  shard < 0 ||
  shard >= shards
)
  throw new Error("Invalid voice batch partition");
const wanted = loadVoiceLines()
  .filter(
    (line) =>
      which === "all" ||
      (which === "arabic"
        ? line.kind === "arabic"
        : which === "step1"
          ? line.kind === "tts" && isStepOneLine(line)
          : line.id.startsWith(which)),
  )
  .filter((_, index) => index % shards === shard);
mkdirSync(tmp, { recursive: true });
const counts = { kept: 0, made: 0, failed: 0 };
for (const line of wanted) {
  const result = render(line);
  counts[result] += 1;
  const { voice, speaker } = lineVoice(line);
  console.log(`${result.padEnd(6)} ${line.id}  [${speaker}: ${voice}]`);
}
console.log(
  `${wanted.length} clips: ${counts.made} made, ${counts.kept} kept, ${counts.failed} failed`,
);
if (counts.failed > 0) process.exit(1);

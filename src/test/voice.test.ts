import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import common from "@/content/voice-common.json";
import healthy from "@/content/healthy-use.json";
import { allDuas } from "@/features/lessons/duas";
import { allLessons } from "@/features/lessons/lesson-library";
import { audioManager, MISSING_VOICE_WAIT_MS } from "@/lib/audio/audio-manager";
import { feedbackLines, pickFeedback } from "@/lib/audio/feedback";
import {
  ARABIC_SPEAK_AS,
  arabicSpeakable,
  SPEAK_AS,
  speakable,
} from "@/lib/audio/pronunciation";
import { collectVoiceLines, isStepOneLine, lineVoice } from "@/lib/audio/voice-lines";
import { voiceRole } from "@/lib/audio/voice-roles";
import {
  ARABIC_VOICE,
  VOICE_ROLES,
  VOICE_SETS,
  VOICE_STYLE,
  voiceFor,
} from "@/lib/audio/voices";

const lines = collectVoiceLines({ lessons: allLessons, duas: allDuas, healthy, common });
const byId = new Map(lines.map((line) => [line.id, line]));
const ARABIC = /[\u0600-\u06FF]/;
const BANGLA = /[\u0980-\u09FF]/;
const file = (path: string) => resolve(process.cwd(), path);
const manifest = JSON.parse(readFileSync(file("scripts/voice-manifest.json"), "utf8")) as Record<
  string,
  {
    voice: string;
    role: string;
    speak: string;
    text: string;
    fingerprint: string;
    source?: string;
    reviewed?: boolean;
  }
>;
const arabicReview = readFileSync(file("public/audio/voice/ARABIC-REVIEW.md"), "utf8");

describe("voices", () => {
  it("has a voice for every role in every set", () => {
    for (const set of Object.values(VOICE_SETS))
      for (const role of VOICE_ROLES) expect(set[role]).toMatch(/\S/);
  });
});

describe("who speaks a voice id", () => {
  it("follows the rules in order", () => {
    expect(voiceRole("x/intro", { step: "intro", character: "amina" })).toBe("amina");
    expect(voiceRole("x/intro", { step: "intro", character: "noor" })).toBe("noor");
    expect(voiceRole("x/watch-1", { step: "story" })).toBe("story");
    expect(voiceRole("healthy-use-break")).toBe("story");
    expect(voiceRole("x/mission", { step: "mission" })).toBe("amina");
    expect(voiceRole("common/retry-1")).toBe("amina");
    expect(voiceRole("common/praise-2")).toBe("cheer");
    expect(voiceRole("common/reward-1")).toBe("cheer");
    expect(voiceRole("x/choose-1")).toBe("noor");
    expect(voiceRole("healthy-use-prayer-asr")).toBe("noor");
  });

  it("lets the override file win", () => {
    expect(voiceRole("x/choose-1", { step: "other" }, { "x/choose-1": "story" })).toBe("story");
    expect(voiceRole("x/choose-1", { step: "other" }, { "x/choose-1": "nobody" })).toBe("noor");
  });

  it("gives the documented role to real lines", () => {
    expect(byId.get("common/home-noor")?.role).toBe("noor");
    expect(byId.get("common/home-amina")?.role).toBe("amina");
    expect(byId.get("common/home-games")?.role).toBe("noor");
    expect(byId.get("common/praise-3")?.role).toBe("cheer");
    expect(byId.get("common/retry-2")?.role).toBe("amina");
    expect(byId.get("healthy-use-break")?.role).toBe("story");
    expect(byId.get("healthy-use-prayer-fajr")?.role).toBe("noor");
    expect(byId.get("bismillah-plate/story")?.role).toBe("story");
    expect(byId.get("bismillah-plate/intro")?.role).toBe("amina");
  });
});

describe("pronunciation", () => {
  it("rewrites every listed word for the voice", () => {
    for (const [written, spoken] of SPEAK_AS)
      expect(speakable(`চলো, ${written}।`)).toContain(spoken);
    expect(speakable("মাশাআল্লাহ! খুব সুন্দর হয়েছে।")).toBe("মা-শা-আল্লা-হ! খুব সুন্দর হয়েছে।");
  });

  it("prefers the longest phrase", () => {
    expect(speakable("ওয়া আলাইকুমুস সালাম")).toBe(
      SPEAK_AS.find(([w]) => w === "ওয়া আলাইকুমুস সালাম")?.[1],
    );
  });

  it("says digits as words and drops marks and emoji", () => {
    expect(speakable("«৩» বার, 10 মিনিট 🌙")).toBe("তিন বার, দশ মিনিট");
  });

  it("never changes the text on screen", () => {
    const line = byId.get("common/home-noor");
    expect(line?.text).toBe(common["common/home-noor"].text);
    expect(line?.speak).not.toBe(line?.text);
    expect(byId.get("healthy-use-break")?.text).toBe(healthy.break_bn);
    expect(byId.get("healthy-use-prayer-asr")?.text).toBe(
      "এখন আসর এর সময়। চলো সালাতের জন্য তৈরি হই।",
    );
  });
});

describe("who may read Arabic", () => {
  const arabic = lines.filter((line) => line.kind === "arabic");

  it("never sends Arabic script to a Bangla voice, or Bangla to the Arabic voice", () => {
    for (const line of lines) {
      if (line.kind === "tts") expect(line.speak, line.id).not.toMatch(ARABIC);
      else {
        expect(line.speak, line.id).toMatch(ARABIC);
        expect(line.speak, line.id).not.toMatch(BANGLA);
      }
    }
    for (const set of Object.values(VOICE_SETS))
      for (const role of VOICE_ROLES) expect(set[role]).not.toBe(ARABIC_VOICE);
  });

  it("gives duas, salah recitations and Arabic reading cards to the Arabic voice", () => {
    const ids = new Set(arabic.map((line) => line.id));
    for (const dua of allDuas) expect(ids.has(dua.voice), dua.voice).toBe(true);
    for (const lesson of allLessons)
      for (const step of lesson.steps) {
        if (step.type === "dua" || step.type === "glyph_card")
          expect(ids.has(step.voice), step.voice).toBe(true);
        if (step.type === "dua" && step.reminder)
          expect(ids.has(step.reminder.voice), step.reminder.voice).toBe(true);
      }
    expect(arabic).toHaveLength(72);
    for (const line of arabic) expect(lineVoice(line).voice, line.id).toBe(ARABIC_VOICE);
  });

  it("says a digit, a bare letter or a mark by its name and every other text as written", () => {
    expect(arabicSpeakable("١")).toBe("وَاحِد");
    expect(arabicSpeakable("١٠")).toBe("عَشَرَة");
    expect(arabicSpeakable("ع")).toBe("عَيْن");
    expect(arabicSpeakable("بِسْمِ اللَّهِ")).toBe("بِسْمِ اللَّهِ");
    for (const line of arabic)
      if (!(line.text in ARABIC_SPEAK_AS)) expect(line.speak, line.id).toBe(line.text);
  });

  it("keeps every generated Arabic clip unreviewed, in the review list, with its file", () => {
    for (const line of arabic) {
      expect(line.reviewed, line.id).toBe(false);
      expect(arabicReview, line.id).toContain(`\`${line.id}\``);
      const entry = manifest[line.id];
      // A clip without a manifest entry is a person's recording saved over the generated one.
      if (entry) {
        expect(entry.voice, line.id).toBe(ARABIC_VOICE);
        expect(entry.source, line.id).toBe("generated");
        expect(entry.reviewed, line.id).toBe(false);
        expect(entry.speak, line.id).toBe(line.speak);
      }
      const path = file(`public/audio/voice/${line.id}.mp3`);
      expect(existsSync(path), line.id).toBe(true);
      expect(readFileSync(path).byteLength, line.id).toBeGreaterThan(1000);
    }
    expect(arabicReview.match(/\| not reviewed \|$/gm)).toHaveLength(arabic.length);
  });

  it("leaves the content's own verified flags untouched", () => {
    expect(allDuas.every((dua) => dua.verified === false)).toBe(true);
  });
});

describe("the Bangla clips", () => {
  it("has generated every step-one clip with the voice of its role", () => {
    const stepOne = lines.filter((line) => line.kind === "tts" && isStepOneLine(line));
    expect(stepOne).toHaveLength(30);
    for (const line of stepOne) {
      expect(manifest[line.id]?.voice, line.id).toBe(voiceFor(line.role));
      expect(existsSync(file(`public/audio/voice/${line.id}.mp3`)), line.id).toBe(true);
    }
  });

  it("has every Bangla lesson clip in the approved speaker's voice, without changing its text", () => {
    const lessonLines = lines.filter((line) => line.kind === "tts" && !isStepOneLine(line));
    expect(lessonLines).toHaveLength(149);
    for (const line of lessonLines) {
      const entry = manifest[line.id];
      const fingerprint = createHash("sha256")
        .update(`${line.speak}\n${voiceFor(line.role)}\n${VOICE_STYLE[line.role]}`)
        .digest("hex")
        .slice(0, 16);
      expect(entry, line.id).toEqual({
        voice: voiceFor(line.role),
        role: line.role,
        speak: line.speak,
        text: line.text,
        fingerprint,
      });
      const path = file(`public/audio/voice/${line.id}.mp3`);
      expect(existsSync(path), line.id).toBe(true);
      expect(readFileSync(path).byteLength, line.id).toBeGreaterThan(1000);
    }
  });
});

describe("answer feedback", () => {
  it("picks only lines of the asked kind", () => {
    expect(feedbackLines("praise").map((line) => line.id)).toEqual([
      "common/praise-1",
      "common/praise-2",
      "common/praise-3",
    ]);
    expect(pickFeedback("retry", () => 0).id).toBe("common/retry-1");
    expect(pickFeedback("retry", () => 0.99).id).toBe("common/retry-2");
    expect(pickFeedback("reward", () => 0.6).id).toBe("common/reward-2");
  });

  it("never follows a line with one that opens with the same phrase", () => {
    const praise = "মাশাআল্লাহ! খুব সুন্দর হয়েছে।";
    for (const roll of [0, 0.3, 0.5, 0.7, 0.99]) {
      expect(pickFeedback("praise", () => roll, praise).text).not.toMatch(/^মাশাআল্লাহ/);
      expect(pickFeedback("reward", () => roll, praise).id).toBe("common/reward-2");
      expect(pickFeedback("reward", () => roll, "আলহামদুলিল্লাহ! তুমি পারলে।").id).toBe(
        "common/reward-1",
      );
    }
  });
});

describe("a missing voice file", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  /** A clip whose file is not there: the browser reports an error and play() fails. */
  class MissingAudio {
    muted = false;
    volume = 1;
    loop = false;
    addEventListener() {}
    pause() {}
    play() {
      return Promise.reject(new Error("no file"));
    }
  }

  it("does not hold a step up", async () => {
    vi.stubGlobal("Audio", MissingAudio);
    audioManager.unlock();
    await expect(audioManager.playVoice("/audio/voice/none.mp3")).resolves.toBe("missing");
  });

  it("makes an automatic step wait three seconds instead", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("Audio", MissingAudio);
    audioManager.unlock();
    let done = false;
    void audioManager.playVoiceOrWait("/audio/voice/none.mp3").then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(MISSING_VOICE_WAIT_MS - 1);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(done).toBe(true);
  });
});

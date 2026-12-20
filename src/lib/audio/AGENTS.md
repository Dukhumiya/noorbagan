# src/lib/audio

- Voice names live only in `voices.ts` (`ACTIVE_SET` is the one line to change); nothing else names a voice.
- Who speaks a voice id: `voice-roles.ts`, with exceptions in `src/content/voice-roles.json`.
- The Arabic voice is `ARABIC_VOICE` in `voices.ts`; `lineVoice` (in `voice-lines.ts`) picks the voice and style of a line. Arabic spoken forms (digit, bare letter, mark): `ARABIC_SPEAK_AS` in `pronunciation.ts`.
- Spoken spellings: `pronunciation.ts` (`SPEAK_AS`, `speakable`). Only the text sent to the voice is rewritten; on-screen text never is.
- Common lines (home, praise, retry, reward): `src/content/voice-common.json`, picked through `feedback.ts`.
- `voice-lines.ts` (`collectVoiceLines`) lists every voice id with its on-screen text; duas, salah recitations, glyph cards and any Arabic-script label are `kind: "arabic"`, `reviewed: false`; `scripts/voice-generate.ts` throws if a Bangla voice gets Arabic script or the Arabic voice gets Bangla, and never overwrites an Arabic clip that has a file but no manifest entry (a person's recording).
- Clips are made offline: `bun scripts/voice-lines.ts` (list + `public/audio/voice/ARABIC-REVIEW.md`), then `bun scripts/voice-generate.ts step1|arabic|all|<id prefix>` into `public/audio/voice/<id>.mp3`, resumable through `scripts/voice-manifest.json` (fingerprint of speak + voice + style). The running app never calls a speech service.
- `playVoice` resolves "played", "missing" or "stopped"; a missing clip never blocks a step, and `playVoiceOrWait` waits 3 s for automatic steps.

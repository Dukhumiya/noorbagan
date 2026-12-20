# Arabic, dua and Quran clips with Training Voiceover 2 (ar-001)

## What you will get

- The 72 clips that are silent today get a voice, all read by Training Voiceover 2 (ar-001):
  - 60 reading-practice clips: Arabic numbers (20), harakat (9), Quran words (8), joining (7), sukun and shadda (7), first words (6), makhraj (3).
  - 12 dua and salah clips: Little Masjid (6), Bismillah Plate (4), Wudu Drop (1), the sample lesson (1).
- They play in the same places the app already expects them: dua screens, the two-rak'ah walkthrough, letter and number cards, and tap items. No screen changes for children.
- The four Bangla voices (নূর, আমিনা, praise, story) stay exactly as they are and still never read Arabic. Only the Arabic voice reads Arabic, and it never reads Bangla.
- Mute still means silence, and the Arabic text stays on screen as it is now.

## Kept unverified

- Each of the 72 clips is recorded as "generated, not reviewed" in the clip list.
- The list `HUMAN-NEEDED.md` becomes a review list: one row per clip with the Arabic text, the Bangla pronunciation, and an empty "reviewed by" column for the teacher or qari.
- The checking page `/dev/voice` (behind the parent gate) gets an "Arabic, not reviewed" section so a teacher can play all 72 in order.
- The lessons and duas keep `verified: false`. Generating audio does not change any of those flags.
- When a teacher records a clip, saving it under the same name replaces the generated one, with no code change.

## Things to know before approving

- I cannot judge tajwid or makhraj. I will check that each clip says the right words by transcribing it, but only a teacher can confirm it is recited correctly.
- Single letters with harakat and the three makhraj clips are where a generated voice is most likely to be wrong. I will list any clip whose transcription does not match so you can decide on it.
- Arabic digits shown on screen (١, ٢ …) will be spoken as their Arabic number words (واحد, اثنان …); the screen keeps the digit.
- Estimated cost: under 1 credit for all 72 clips.
- No change to the database, sign-in, or any other part of the app.

## Steps

1. Add the Arabic voice and its speaking style (slow, clear, teacher-like, no melody) in the one voice file.
2. Let the clip builder send Arabic lines to that voice only, and keep refusing Arabic for the four Bangla voices.
3. Generate the 72 clips, level their loudness with the existing clips, and save them with the others.
4. Rebuild the review list and add the "not reviewed" section to `/dev/voice`.
5. Check: transcribe every clip against its text, play all 72 on `/dev/voice`, play one dua lesson and one reading lesson on a phone-sized screen, confirm mute is silent, run the tests.
6. Update the project rules and the open-task list to match your new decision.

## Technical details

- `src/lib/audio/voices.ts`: add `ARABIC_VOICE = "ar-001-training-2"` and `ARABIC_VOICE_STYLE`; still the only file naming a voice.
- `src/lib/audio/voice-lines.ts`: lines of `kind: "human"` become `kind: "arabic"` with `speak` set to the Arabic text verbatim (harakat kept) and `review: "unverified"`; digit labels map to number words through a small table in `pronunciation.ts`.
- `scripts/voice-generate.ts`: `render` picks `ARABIC_VOICE` for `kind: "arabic"`; throws if a Bangla role voice gets Arabic script or the Arabic voice gets Bangla script. Manifest entries gain `source: "generated"` and `reviewed: false`; a file with no matching fingerprint is treated as a human recording and never overwritten.
- `scripts/voice-lines.ts`: writes `public/audio/voice/ARABIC-REVIEW.md` in place of `HUMAN-NEEDED.md`.
- `src/routes/dev.voice.tsx`: one extra section listing the Arabic clips with their review state.
- `src/test/voice.test.ts`: replace "human clips are never in the manifest" with: every Arabic clip uses the Arabic voice, is `reviewed: false`, is in the review list, and no Bangla voice has Arabic script in `speak`.
- Root `AGENTS.md` and `src/lib/audio/AGENTS.md`: reword the AI-voice rule to the new decision; `roadmap.md`: replace "human recordings" waiting items with "teacher review of 72 generated clips".

## Optional ideas

- A small "not yet reviewed by a teacher" note in the parent area, so parents know the status of the Arabic audio.

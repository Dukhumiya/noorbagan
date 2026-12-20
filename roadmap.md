# Current work: আমার ছোট্ট মসজিদ (little-masjid)
- [x] Eight JSON lessons, `duas.json`, posture file with unfilled boys'/girls' flags.
- [x] masjid-build and salah-pose scenes (3D and flat), mirror mode, card ordering, 2-rak'ah walkthrough.
- [x] Masjid as one growing garden object outside the 8 reward spots; tests and browser walkthroughs.

- [x] 2026-12-20: daily wall removed; all daily lessons open any time, "আজকের পাঠ" is a suggestion, "সব খেলা" on Child Home.

# Voice-over
- [x] Step 1 (2026-12-20): voice system (voices, roles, pronunciation, manifest), /dev/voice, and the 29 home, feedback, healthy-use and pronunciation-sample clips.
- [x] Step 2 (2026-12-20): all 149 Bangla lesson clips generated with the approved four-role set; all 149 played through /dev/voice, sample lesson and mute checked, 135 tests passed. The original 29 clips are unchanged.
- [x] Step 3 (2026-12-20): 72 Arabic, dua and Quran clips with the Arabic voice, unreviewed; review list and /dev/voice section; all 72 played on /dev/voice, 137 tests pass. Not replayed inside a lesson. Transcription did not match for عَشَرَة and قَمَر (heard lengthened) and was unclear for the six one-syllable harakat cards (bi, bu, ti, tu, thi, thu).

# Offline (three parts, 2026-12-20)
- [x] Part A: offline page, page cache, waiting updates, game-file fallback. Checked on a local production build; the update button itself (needs a second deployed version) is not exercised.
- [x] Part B: calm behaviour when Supabase is unreachable; sync line in the Parent Area. Not checked with a signed-in parent (child add/edit offline, pending count dropping after sync).
- [x] Part C: voice packs saved gently; parent control "ফোনে রাখা কণ্ঠ". Not checked on an iPhone. Open: the "sample" game is active but its clips are in no pack (the brief excludes sample/).

# Waiting
- [ ] Scholar check of the ayah on public/offline.html (Al-Baqarah 2:153), verified:false.
- [ ] User: teacher/qari review of the 72 generated Arabic clips in `public/audio/voice/ARABIC-REVIEW.md` (owner chose voice ar-001-training-2 on 2026-12-20); a person's recording saved under the same name replaces a clip.
- [ ] User: scholar/qari review of the 14 Arabic and Quran reading lessons (harakat, joining, sukun-shadda, first-words, makhraj, quran-words, arabic-numbers): Bangla pronunciation spellings, the three makhraj groups, the surah and ayah numbers of the 8 Quran words, and the Arabic text; all stay `verified: false` until then.
- [ ] User: fill the boys'/girls' posture differences in `src/content/salah-postures.json`; scholar review of `duas.json` and the masjid lessons.
- [ ] User: scholar review of Islamic content; human recordings can later replace the generated Bangla wudu narration and break line.
- [ ] Real parent accounts/devices: live multi-device sync and two-parent RLS verification (mocked-account checks are not live verification).
- [ ] Deployed PWA and low-cost phone: offline cold launch/install, real audio and performance verification.

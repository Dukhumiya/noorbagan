# Current work: আমার ছোট্ট মসজিদ (little-masjid)
- [x] Eight JSON lessons, `duas.json`, posture file with unfilled boys'/girls' flags.
- [x] masjid-build and salah-pose scenes (3D and flat), mirror mode, card ordering, 2-rak'ah walkthrough.
- [x] Masjid as one growing garden object outside the 8 reward spots; tests and browser walkthroughs.

- [x] 2026-12-20: daily wall removed; all daily lessons open any time, "আজকের পাঠ" is a suggestion, "সব খেলা" on Child Home.

# Voice-over
- [x] Step 1 (2026-12-20): voice system (voices, roles, pronunciation, manifest), /dev/voice, and the 29 home, feedback, healthy-use and pronunciation-sample clips.
- [x] Step 2 (2026-12-20): all 149 Bangla lesson clips generated with the approved four-role set; all 149 played through /dev/voice, sample lesson and mute checked, 135 tests passed. The original 29 clips are unchanged; the 72 human-only clips stay silent.

# Waiting
- [ ] User: human recordings (qari / Arabic teacher) for the 72 clips in `public/audio/voice/HUMAN-NEEDED.md`; they are never generated.
- [ ] User: scholar/qari review of the 14 Arabic and Quran reading lessons (harakat, joining, sukun-shadda, first-words, makhraj, quran-words, arabic-numbers): Bangla pronunciation spellings, the three makhraj groups, the surah and ayah numbers of the 8 Quran words, and the Arabic text; all stay `verified: false` until then.
- [ ] User: human recordings for those lessons as `public/audio/voice/arabic-prep/<lesson-id>/<step>.mp3`; none exist yet, so the lessons are silent with text on screen.
- [ ] User: fill the boys'/girls' posture differences in `src/content/salah-postures.json`; scholar review of `duas.json` and the masjid lessons; human recordings for them.
- [ ] User: scholar review of Islamic content; human recordings can later replace the generated Bangla wudu narration and break line.
- [ ] Real parent accounts/devices: live multi-device sync and two-parent RLS verification (mocked-account checks are not live verification).
- [ ] Deployed PWA and low-cost phone: offline cold launch/install, real audio and performance verification.

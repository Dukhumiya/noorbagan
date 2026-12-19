# Bismillah Plate

## Goal
Add “বিসমিল্লাহ প্লেট” (`bismillah-plate`) for ages 1–5 using the existing lesson engine. Keep it separate from today's lesson, preserve all other games, and use only the connected external Supabase project and Cloudflare-compatible code.

## Meal flow
1. Child Home gets a big plate button labelled “খাওয়ার সময়” for age bands `1-3` and `4-5`.
2. Intro: “খাওয়ার আগে কী করি?”
3. `wash-hands`: a low-poly sink/kolshi and water stream. Three deliberate taps on large water drops; recorded voice counts “এক, দুই, তিন”.
4. `dining-mat`: its own short step, between washing hands and Bismillah. A floor dostorkhan with rice, dal, banana, and faceless আমিনা sitting modestly.
5. Bismillah dua card with “একসাথে বলি”, using the engine's twice-played voice behaviour.
6. `right-hand`: choose the right of two hand shapes. Correct choice gives the plate a warm material glow, not a new light or post-processing. Wrong choice shows “আবার চেষ্টা করি” and a hint. From the fourth different calendar day the child plays, add “সামনে থেকে খাই”.
7. Rest mode: “এখন ফোন রাখি, খাবার খাই”. Fade once to a very dim, still plate and moon. No child navigation, progress controls or animation loops remain visible.
8. A parent holds the small parent control continuously for two seconds. Releasing early, moving away or cancelling does not exit. This is a parent-only meal exit, not a mission confirmation or settings shortcut.
9. After the meal: ages 4–5 see the full after-eating dua; ages 1–3 see “আলহামদুলিল্লাহ”. Award exactly one plate star, saved once, then return to the garden. Every seven completed-meal stars earns another mango tree.

Aim for 60–90 seconds of child-paced interaction before rest, without a timer, forced delays or countdown pressure. Actual duration depends on the child's taps and supplied recordings.

## Rest stages and audio
- Stage 1: one calm 2–3 minute voice-only story, once, then silence.
- Stage 2: one soft opening voice line, then silence.
- Stage 3: no audio; the still plate fades fully dark.
- Stop other narration and nature loops on entering rest. Stop the story on exit. Returning from a backgrounded screen must not replay it.
- I draft the simple Bangla story in the content file, marked unverified, for your review and recording. No generated voice, music, synthetic sounds or silent fake recording.
- Without supplied recordings, the flow remains usable and quiet; the story duration and spoken counting cannot be delivered or audibly verified until recordings are provided.

## Content
Put meal content in `src/content/lessons/bismillah-plate/*.json`, validated by the lesson schema. Keep all prompts, narration, counting lines, rest-stage text, story script and duas in these files, not in screens. Every lesson and Islamic content item is `verified: false`.

Include Arabic text, Bangla pronunciation and meaning for:
- Bismillah: بِسْمِ اللَّهِ
- If forgotten at the start: بِسْمِ اللَّهِ أَوَّلَهُ وَآخِرَهُ
- After eating, ages 4–5: الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ

Offer the forgotten-start dua as an optional reminder on the Bismillah card; do not add an extra compulsory step. Use age-conditioned content for the shorter after-meal card.

## Limits, play days and rewards
- Use the child's device-local calendar day, as the existing today's-lesson rule does.
- Maximum four new meal sessions per child per day. Reserve a session when entering the meal flow; an unfinished session can resume without using another slot. At the limit, keep a calm unavailable plate card rather than a failure screen.
- Count distinct days on which the child starts playing, including the current day, not completed meals or days since installation. The fourth play day unlocks “সামনে থেকে খাই”; later plays that day keep it unlocked.
- Only the completed after-meal flow earns a star. Reloads, resumes and repeated completion taps cannot duplicate it.
- Derive plate stars and mango-tree milestones from saved completed meal rows, never a separate reward balance.
- Meal sessions must neither mark today's lesson done nor appear as ordinary lesson replays. Preserve regular lesson progress and mission rules.
- Retain all earned meal-tree milestones. Where the garden needs compact display, group trees with a count rather than discarding earned milestones or displacing ordinary lesson rewards.

## Parent Area
Behind the existing multiplication gate, add “খাওয়ার সময়ের নিয়ম” with stage 1/2/3 choices and one-line explanations. Include the exact tip: “প্রথম সপ্তাহে stage 1, তারপর ধীরে ধীরে stage 3।”

Read and update the existing `family_settings.meal_mode_stage` only; do not change unrelated settings. Cache the parent's setting for offline meals, defaulting to stage 1 until a saved setting is available. Show whether a change is waiting to sync instead of claiming an unsaved change succeeded.

## Technical details and build order
1. Extend the existing schema, step rules and player with data-driven interactive-scene, rest and age/play-day conditions. Use meal completion handling without altering ordinary lesson completion. Keep the meal game out of `active_games` for daily lessons, and make daily-selection checks consider only ordinary lesson rows.
2. Extend `LessonSceneHost` and the scene registry with typed interaction state/callbacks for `wash-hands`, `dining-mat` and `right-hand`. Each scene has a flat equivalent with the same rules and large accessible touch controls. Keep 3D lazy and client-only, primitive models, roughly 30k triangles maximum, one hemisphere and one directional light, no shadows or post-processing. Unmount the animated 3D scene in rest mode.
3. Add IndexedDB meal-session and family-setting stores with a versioned upgrade preserving children/progress. Meal rules remain plain TypeScript. Persist enough session state to resume rest without replaying the story or duplicating rewards.
4. The live `progress` table is unique per child/lesson and requires 1–3 stars, so repeated meals and unfinished sessions need a separate `meal_sessions` table rather than overloading lesson IDs. Proposed fields: `id`, `child_id`, `local_day`, `daily_slot` (1–4), `started_at`, nullable `completed_at`. Unique `(child_id, local_day, daily_slot)` limits the synced day to four sessions; completed rows each represent one star. Index child ownership/lookups. Grant only the needed authenticated access, revoke public/anon access, enable RLS and scope every allowed operation through the child's parent. Do not alter existing progress constraints.
5. Show the complete SQL migration before applying it in build mode. Apply only after approval. Verify policies, grants and constraints on the connected external Supabase project; no database change happens during planning.
6. Extend the browser-side family/progress sync path to upload local meal rows in batches and merge remote rows on family refresh. Coordinate meal/progress sync through one shared at-most-once-per-minute schedule, with no Supabase request per tap. Cache setting changes locally and sync as authenticated parent-owned writes. Handle daily-slot conflicts without counting duplicates; never mark a failed upload as synced. Clear meal/settings copies with the existing sign-out cleanup and remove a deleted child's meal copies.
7. Add the meal route with `ssr: false`, age/profile checks and resume handling. Connect the Home plate button, parent stage controls, garden milestone rendering and shared audio manager. Cache meal code/content and supplied voice recordings through the existing PWA setup.

Offline devices cannot enforce an instantaneous family-wide cap against other offline devices. Each device enforces four locally; synced slots reconcile to four. Progress saved independently on multiple offline devices may require conflict reconciliation after reconnecting.

## Checks
- Unit tests: age eligibility, four-slot cap, resume without a new slot, play days 1–3 versus 4, exactly three wash taps, right-hand gentle retry, one star per completed session, tree thresholds 6/7/13/14, age-specific dua, rest stage behaviour and long-press cancellation.
- Regression tests: ordinary lesson selection, end curtain, replay and mission confirmation remain unchanged; a meal never consumes today's lesson.
- Browser walkthroughs: mobile portrait and desktop, all three scenes and their flat fallbacks, fourth-play-day content, all rest stages, cancelled and successful parent holds, reload during rest, completion, daily limit, tree award, parent gate/settings and offline persistence.
- Live Supabase checks: owner-only access, denied other-family/anon access, batch sync, duplicate completion and slot-conflict handling. Do not create or edit `auth.users` for testing.
- Check current build errors after implementation. Actual voice quality, story timing, offline installation and low-cost-phone smoothness need real-device checks and your recordings.

## Waiting on you after implementation
The story script and Islamic wording need your review and a scholar's verification. Voice recordings are needed for audible narration, counting, duas and the 2–3 minute stage 1 story; until supplied, those parts remain quiet.

# পানির ফোঁটার অজু (wudu-drop)

Add the six-day Hanafi wudu game to the existing lesson engine for age bands 4–5 and 6–8. Reuse the current JSON lesson library, lesson player, local-first progress, garden rewards and parent mission confirmation; do not change the other games or the Welcome/Home presentation.

## Lesson content and progression

Create `src/content/lessons/wudu-drop/wudu-day-1.json` through `wudu-day-6.json`, each with `game: "wudu-drop"`, `day_order` 1–6, `verified: false`, and a final mission followed by its reward. Register `wudu-drop` in `src/content/games.json` after the existing sample game.

Every lesson opens with a choice between নূর and আমিনা, both drawn in the active child profile's colour. The choice lasts only for that lesson; no gender or other profile field is saved.

| Day | Lesson | Guidance | Garden reward |
| --- | --- | --- | --- |
| 1 | The four fard parts in order: face; both arms including elbows; wiping a quarter of the head; both feet including ankles | The next part is highlighted and named | Flower bed |
| 2 | The same four fard parts | The next part is highlighted, without the order being named | Flower bed |
| 3 | Full wudu with the sunnah steps in order | The next part is highlighted | Flower bed |
| 4 | Full wudu with the sunnah steps in order | No advance highlight; a gentle hint appears after a wrong tap | Flower bed |
| 5 | Full wudu with the sunnah steps in order | No highlight; the child finds the order alone | Flower bed |
| 6 | `choose` quiz on the order | Quiz choices and the existing gentle retry hint | Small fountain, once, for finishing the game |

The full-wudu order in the day 3–5 files is: intention, Bismillah, wash hands to wrists three times, miswak, rinse mouth three times, rinse nose three times, face three times, right arm then left arm three times, wipe the whole head once, wipe the ears, right foot then left foot three times. Intention and Bismillah remain lesson content steps; the physical actions are ordered interactive steps.

Each lesson ends with the mission text `এখন আব্বু বা আম্মুর সাথে সত্যি অজু করো।` and then the normal reward and শেষ curtain. Replays remain available through the existing finished-lesson rules.

## Wudu scene and interaction

- Add `wudu-ghat` to the lesson scene registry with a client-only 3D scene and a matching flat fallback.
- Build a low-poly village pond ghat from primitives: steps, pond edge and a small badna. Keep the existing two-light, no-shadow setup and the roughly 30k-triangle ceiling; use simple pooled/instanced water particles rather than a fluid simulation.
- Show the selected faceless child in the profile colour. Only the wudu scene receives the selected variant and colour; existing characters and scenes keep their current appearance.
- Add a data-driven `wudu_sequence` step type rather than hard-coding wudu in a screen. Its JSON defines the ordered parts, Bangla labels and voice ids, pours per part, whether an action uses water, and the day's guidance level.
- The step owns the ordered interaction and passes active/completed parts, pour count and water level to the scene. Body parts highlight only when that day's guidance allows it. Both 3D and flat versions provide large accessible tap targets.
- Each washable part needs three pours; head and ear wiping happen once. Correct taps advance the sequence and use the existing correct-tap haptic. Wrong taps show `আবার চেষ্টা করি` with the lesson's hint and never produce a fail screen.

## Water saver and rewards

- Days 1–5 show a small water jar beside the ghat. It drains on taps, including mistaken or extra taps, but running out never blocks the lesson or shows a failure.
- The jar starts with a small surplus above the water needed for that lesson. Finishing with water left earns one bonus flower bed in addition to that day's normal reward. Day 6 is a quiz and has no water jar.
- Persist a `water_saved` flag on the lesson's progress row, locally and in Supabase, so the bonus survives reloads and sync. Replaying a lesson preserves an already-earned bonus.
- Extend garden placement derivation so a progress row with `water_saved` also produces a flower-bed placement. No separate reward table or independently stored reward state.
- Days 1–5 use the existing `flower_bed` garden item; day 6 uses the existing `fountain` item. Parent-confirmed missions keep the existing golden glow.

## Progress and sync

Add `waterSaved` to the local progress model and `water_saved` to the remote progress mapping. Include it in the existing once-a-minute batched upsert; no Supabase call is added to a tap.

Before applying the remote change, show this SQL for approval:

```sql
alter table public.progress
  add column if not exists water_saved boolean not null default false;
```

Existing rows keep `false`; current RLS policies and grants remain unchanged.

## Files and engine wiring

- Extend `lesson-schema.ts` with the wudu step and per-lesson character-choice flag.
- Add the wudu step renderer to `LessonPlayer.tsx` and a plain-TypeScript `wudu-rules.ts` for order, pours, guidance and water calculations.
- Extend `LessonSceneProps` with optional wudu state and tap callbacks, then register the 3D and flat `wudu-ghat` scenes.
- Keep all Bangla text, duas and narration references in the six JSON files. Voice ids will point to future human recordings; no music, synthetic voice or other audio is generated.
- The existing Parent Area progress list will show the finished wudu lessons and pending missions without a new parent control.

## Verification

- Unit-test the wudu order, three-pour rule, decreasing guidance, water saving, bonus preservation on replay, schema validation and bonus garden placement.
- In the browser, play day 1 with both character choices, check wrong-tap hints and three pours, finish with water left and confirm the bonus flower, then check day 5 without highlights and day 6 with the fountain.
- Check the flat fallback, offline completion and queued sync, parent mission confirmation and golden glow, and that healthy-use admission and the existing sample and meal lessons still work.
- Inspect the 3D scene for a working first frame and confirm the lighting, triangle budget and flat fallback; real-phone smoothness and human voice recordings remain separate checks.

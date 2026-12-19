# Parent picks today's lesson ("আজকের পাঠ বেছে নিন")

## What the parent sees

A new card in the Parent Area, "আজকের পাঠ বেছে নিন", placed after "অগ্রগতি". It is only inside the Parent Area, so it is always behind the multiplication gate and never appears in child mode.

- A row of the family's children (colour circle + nickname) to select one child.
- For that child, each active game as a heading, with its lessons in day order. Only lessons that fit the child's age band are listed, and meal sessions are not lessons, so they are left out.
- Each lesson shows "শেষ হয়েছে" or "বাকি".
- Each unfinished lesson has a "আজকের জন্য বাছুন" button. The picked one is marked "আজকের পাঠ" and gets a "বাদ দিন" button that returns the child to the automatic pick.
- Finished lessons cannot be picked.
- If the child has already finished a lesson today, the buttons are off and one line explains: "আজকের পাঠ শেষ হয়েছে। কাল আবার বেছে নিতে পারবেন।"
- With no children on the device, a short empty state like the other cards.

The Bangla wording above is mine; tell me if you want other words.

## How the choice behaves

- The choice belongs to one child and to the device's calendar day on which it was made. The next day it is ignored and the automatic pick returns; nothing has to be cleaned up.
- While it holds, Child Home shows "আজ চলো আমরা [title_bn]" for the picked lesson, and only that lesson (plus replays of finished ones) can be opened, including by direct address.
- The one-lesson-per-day rule is untouched: once any lesson is finished that day, the day is over, whether or not a choice exists.
- A choice that no longer makes sense (lesson already finished, removed from the app, game no longer active, or wrong age band after a profile edit) is ignored and the automatic pick is used.
- Picking works without internet; it is saved on the device first.
- Daily limit and salah pause still decide whether a lesson may start. Nothing in them changes.

## Storage and sync

No new table. The choice needs somewhere to live in Supabase to sync, so two empty-by-default columns are added to the existing `children` table. The current rules on `children` (a parent reads and updates only their own children, no public access) already cover them. This SQL will be applied only after you approve this plan:

```sql
alter table public.children
  add column if not exists today_lesson_id text,
  add column if not exists today_lesson_day date;

alter table public.children
  add constraint children_today_lesson_pair
  check ((today_lesson_id is null) = (today_lesson_day is null));
```

- On the device the choice is saved with the child's profile in IndexedDB, marked as not yet sent.
- The existing progress sync (at most once a minute, when online and signed in) sends unsent choices together with progress, meals, settings and usage. No request is made on the tap itself.
- When the family is refreshed from Supabase, an unsent choice on the device is kept and not overwritten; otherwise the device takes the choice stored in Supabase, so another phone in the family gets it on its next refresh.

## Technical details

- `src/features/lessons/today.ts`: `pickTodaysLesson` takes an optional `chosen: { lessonId, day }`. After the existing "finished today → done" check, if `chosen.day` equals today's local day and the lesson is unfinished, active, non-meal and fits the age band, it is returned; else the current automatic order. `canPlayLesson` is unchanged. A new pure helper lists a child's lessons grouped by active game with done/not done for the card.
- `src/lib/family/child-rules.ts`: `Child` gains optional `todayLessonId`, `todayLessonDay` and a local `pickSynced` flag; `toChild` maps the two new columns.
- `src/lib/family/family-store.ts`: `CHILD_COLUMNS` includes the new columns; new `setTodaysLesson(childId, lessonId | null)` writes IndexedDB with `mutateRow`, updates the store and calls `requestProgressSync()`; new `syncLessonPicks()` updates only the two columns for unsent rows and marks them sent if unchanged meanwhile; `refreshFamily`, `updateChild` keep an unsent local choice.
- `src/lib/progress/progress-store.ts`: `syncProgressNow` also calls `syncLessonPicks()`.
- `src/routes/home.tsx` and `src/routes/lesson.$lessonId.tsx`: pass the active child's choice to `pickTodaysLesson`. No other change to these screens.
- New `src/components/parent/TodayLessonPicker.tsx` using the shared `Card` and `Button`; added to `src/routes/parent.tsx`.
- Tests: choice replaces the automatic pick today; ignored the next day; ignored when finished, inactive or wrong age band; day stays "done" after any lesson is finished; an unsent choice survives a family refresh.
- Checks in the running app: gate → pick a lesson → Child Home shows it → other unfinished lesson address goes back to Home → finish it → no further lesson that day; next-day clock returns the automatic pick; picking offline then syncing once.
- No server functions, no new library, no change to lesson files or `games.json`.

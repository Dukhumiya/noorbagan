# Healthy-use controls

## Agreed behavior

- Track each child's active child-mode time by day, saved offline first and synced to the connected external Supabase.
- Parents choose 10, 15, 20, 30 or 45 minutes; default 20.
- Never interrupt a running lesson for the daily limit or a prayer window. Let it finish, then show the applicable screen. With no lesson running, block immediately and do not allow a new lesson or replay to start.
- A parent may add 10 minutes for that child for today through the multiplication gate. Extensions expire at the next day boundary.
- Prayer pauses use the selected Bangladesh district, Karachi calculation method and Hanafi Asr. No GPS.
- “This week” means today and the six previous days.
- No notifications, streaks, countdown pressure or sibling comparisons.

## 1. Active time and daily break

Count elapsed time while a selected child's Home, replay chooser or active lesson/meal interaction is visible and in use. Do not count Welcome, profile selection, Parent Area, a hidden/background app, either blocking screen, or meal rest mode. Stop counting when the page loses visibility; do not charge the time away when it returns.

Keep elapsed time in seconds, with periodic local checkpoints and immediate checkpoints on route changes, backgrounding, child changes and entry into rest mode. Split time at midnight instead of assigning it all to the day the session began. Use the device's local date for daily usage and the seven-day chart, consistent with the existing meal-day convention. No visible timer.

At the limit, show a full-screen break with faceless নূর stretching and:

> আজ অনেক শিখেছি! এখন চোখকে বিশ্রাম দিই।

Use the existing character system with a gentle stretching pose, a flat fallback and reduced-motion support. Stop the underlying garden/lesson drawing and sound while blocked. Play the break voice once per appearance through the existing voice manager, respecting mute; do not loop it.

The break has no child play action. A small parent control opens the existing multiplication gate; a correct answer permits a +10-minute extension for the selected child today. Re-check the prayer window before reopening child mode. The same child's block survives navigation, reload and offline reopening. Another child's allowance is evaluated independently.

## 2. Prayer pause and lesson admission

Bundle `adhan` and a built-in list of all 64 Bangladesh district names and representative district-center coordinates. Keep coordinates as district reference data, never as a child's location. Use Dhaka by default.

Compute Fajr, Dhuhr, Asr, Maghrib and Isha on-device for the selected district. Sunrise is not a pause. Evaluate windows from the prayer instant inclusive to 20 minutes later exclusive, using Bangladesh time (`Asia/Dhaka`) for prayer-date calculations, independent of the phone's timezone. Check again on foregrounding, at relevant time boundaries and when the parent changes settings.

During a window, show only:

> এখন [ওয়াক্তের নাম] এর সময়। চলো সালাতের জন্য তৈরি হই।

No buttons, countdowns or other actions on this screen. It clears automatically when the window ends. Parents can disable salah pause in the gated Parent Area; the setting does not create a bypass on the prayer screen.

Use one shared admission rule for Home links, replays, direct lesson URLs and meal entry. Read local settings and usage before allowing interaction, with a calm loading state while they load. Navigation or refreshing must not turn a blocked request into an admitted lesson.

A lesson admitted before a limit/window begins is allowed to finish; record its progress first, then show the break/prayer screen at completion. Leaving early ends that protection. If the prayer window has already ended by completion, do not show a stale prayer pause. Prayer takes precedence when both blocks apply; when it ends, show the daily break if still required.

Treat a running meal sequence as a running lesson for this protection: do not cut it off, and never disturb meal rest mode. Rest time is excluded from usage; check blocking again after the meal finishes. New meals remain blocked while child mode is closed.

These are calculated prayer times, not a guarantee of a particular mosque's timetable. Show the calculation method in parent settings, not additional child-facing information.

## 3. Parent controls and progress

Add a healthy-use settings card inside the existing gated Parent Area:

- Daily limit with the five agreed choices.
- Salah pause on/off.
- Bangladesh district picker, default Dhaka.

Extend the existing cached family settings so saving these controls preserves the meal stage, and saving the meal stage preserves the new controls. Keep offline changes pending for the shared sync.

Extend the existing “অগ্রগতি” section, keeping each child in their own card:

- Seven labeled daily bars from oldest to today, with minute values and a seven-day total.
- Finished lessons and existing stars.
- Completed Bismillah meals in those seven days; do not count abandoned meal sessions.
- Pending missions and the existing “নিশ্চিত করুন” action.

Use simple styled bars, not a new chart library. Empty days show zero; missing historical tracking is not invented. Minutes start accumulating after this feature is added. Keep all confirmations behind the parent gate and do not rank children.

## 4. Storage and sync

The database already has `daily_limit_minutes`, `salah_pause` and `district` on `family_settings`. Its current device cache handles only the meal stage; expand that cache rather than adding another settings table.

Add only the storage needed for daily usage and extensions. Proposed remote table: `child_daily_usage`, with child, date, anonymous device identifier, active seconds and extension minutes, plus normal identity/timestamp fields. Unique child/date/device rows keep cumulative uploads retry-safe and let totals from multiple devices be added without one device overwriting another. Device identifiers are random, not fingerprints, and exist only to merge usage.

Create corresponding IndexedDB storage and upgrade the existing database without losing profiles, progress, meals or settings. Keep the device identifier stable across reloads; clear family-owned cached usage on sign-out and child deletion. Never fabricate minutes from old lesson records.

Show the complete SQL before applying it in Build mode. The migration will include ownership checks, nonnegative usage, extensions in 10-minute increments, explicit authenticated grants, owner-scoped RLS, cascading child deletion and timestamp handling. No anonymous/public access. Review the current database permissions before choosing the final migration.

Add usage uploads to the existing shared sync, in batches at most once per minute, with revision checks so an upload cannot mark newer local time as sent. Refresh remote usage when the family is loaded and reconcile it with pending local rows. Use monotonic per-device counters to avoid stale retries reducing totals. Preserve offline-first operation and existing progress/meal sync behavior.

Offline devices cannot know time accrued on another disconnected device until sync; the locally known allowance remains enforceable immediately. This is a parent-control aid, not tamper-proof protection against changing the device clock or deleting browser storage.

No server functions, cron jobs, App Workflows, Lovable Cloud, Lovable AI or hosted-only services. Timing operates only while the app is open and re-evaluates on return; deployment remains compatible with GitHub to Cloudflare.

## Technical build order

1. Verify current permissions and show/apply the minimal external Supabase migration.
2. Add plain TypeScript usage, date, prayer-window, admission and dashboard rules; add their focused tests.
3. Upgrade IndexedDB and extend settings, usage reconciliation and the shared sync.
4. Add one child-mode tracking/blocking coordinator and wire Home, lesson/replay and meal admission and completion to it.
5. Add the break/prayer presentation and shared stretching pose without changing other character behavior.
6. Add gated parent controls and the seven-day progress summary.
7. Check the running app, regression tests and build results; update the roadmap and architecture rules as required.

Keep child-facing text and voice identifiers in content JSON. Use the existing tokens, shared controls, client-only 3D boundaries, two-light/no-shadow rendering and flat fallback. Add only the requested `adhan` dependency.

## Verification

- Unit tests: every limit choice, exact limit boundary, +10 minutes, next-day reset, midnight split, child isolation, hidden/rest exclusions and retry-safe multi-device totals.
- Prayer tests: Karachi/Hanafi parameters, five windows, start/end boundaries, disabled pause, district change, Bangladesh prayer-date handling and both-block precedence.
- Admission tests: immediate blocking with no lesson; no interruption of admitted lesson or meal; blocking at completion/early exit; no stale prayer screen; direct URL and replay protection.
- Dashboard tests: today plus six days, zero days, per-child totals, completed-only meal count and pending missions.
- Browser walkthroughs: daily break, wrong/correct extension gate, reload persistence, prayer boundaries, finishing a running lesson, meal-rest exclusion, parent settings, seven-day chart and offline operation. Check desktop at 1280×1800 and phone size, flat fallback and reduced motion.
- Run existing lesson/meal tests and inspect the latest build result. Verify RLS with separate parent identities when test accounts are available; do not claim real-account sync from mocks alone.

## Voice recording needed

The break line will be prepared with a voice identifier and offline asset path. You must supply a human recording to hear that exact line; no supplied recording has been assumed. The screen and timing can be checked without it.

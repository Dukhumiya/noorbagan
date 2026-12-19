# Noor Bagan: foundation shell

## What you get

A phone-first, portrait, Bangla app shell with no login, no database and no lessons.

```text
Welcome  ──"শুরু করি"──▶  Child Home (3D garden)
                              │  "আজকের পাঠ" card (placeholder, opens nothing)
                              │
                              └─ small parent button ─▶ Parent gate ─▶ Parent Area (placeholder)
```

## Screens

1. Welcome
   - App name "নূর বাগান", নূর and আমিনা standing side by side and waving, one big button "শুরু করি".
   - Shown on first open; after that the app opens straight on Child Home.

2. Child Home
   - A small low-poly garden: grass, a path, a few trees and flowers, a little pond, soft sky.
   - নূর and আমিনা stand in the garden with a gentle idle sway; tapping one makes them wave.
   - One main action: the "আজকের পাঠ" card. Tapping it shows a short gentle note "শীঘ্রই আসছে" and the characters do a happy pose. No lesson opens.
   - A small, quiet parent button in a corner. Nothing else: no links, counters, streaks or rewards.

3. Parent gate
   - A multiplication question in Bangla digits (for example "৭ × ৮ = ?") with a large number pad.
   - A wrong answer gives a new question, with no penalty and no sound.
   - A correct answer opens the Parent Area for this visit only; it locks again when the parent leaves.

4. Parent Area (placeholder)
   - A heading, a short line saying settings and the dashboard will come later, and a button back to the child screen.

## The two characters

- নূর (boy): panjabi and tupi. আমিনা (girl): loose dress and hijab.
- Built only from simple shapes. The head is a smooth plain shape with no eyes, nose, mouth or eyebrows.
- Poses, each a short smooth movement: idle, wave, happy (small hop with raised arms), thinking (hand to head), encouraging (gentle lean and open arms, for "আবার চেষ্টা করি" later).
- Both characters share one body and pose system, so later lessons can ask either one for any pose.

## Sound

- A voice-only sound manager with two channels: voice (narration) and nature (water, birds, wind).
- One voice plays at a time; nature sounds play quietly underneath and dip while a voice speaks.
- A mute switch, remembered on the device. Sound starts only after the first tap, as phones require.
- No music, jingles, tones or button clicks anywhere, and no generated or synthetic sounds.
- No audio files are added in this step, so the app is silent for now. The manager is ready for your recordings.

## Install and offline

- The app can be added to the phone's home screen with its own icon and name, opening full screen in portrait.
- After the first visit, the shell, the font and the garden open without internet.
- Offline works only on the deployed site, not in the Lovable preview.

## Not in this step

Login, child profiles, saving progress, Supabase, lessons, duas, content files, purchases, real audio recordings.

## Technical details

- Scaffold: TanStack Start web app (React 19, Vite, Tailwind). No Lovable Cloud, no Lovable AI, no Supabase client yet.
- Routes: `/` (Welcome), `/home` (Child Home), `/parent` (gate, then Parent Area). `/home` and the Welcome character view use `ssr: false`.
- 3D: `three`, `@react-three/fiber@^9`, `@react-three/drei@^10`. Canvas lazy-loaded on the client only. One hemisphere light and one directional light, no shadows, pixel ratio capped at 1.5, repeated plants as instanced meshes, scene well under 30k triangles.
- WebGL check before mounting the canvas; when unavailable, a flat 2D garden and 2D faceless characters drawn as SVG with the same poses in CSS.
- Characters: one `Character` component taking `variant` ("noor" | "amina") and `pose`; poses are joint-angle targets eased each frame, no model files.
- Audio manager: plain HTMLAudioElement wrapper in `src/lib/audio`, channels `voice` and `nature`, no Web Audio oscillators.
- Font: Hind Siliguri via `@fontsource/hind-siliguri`, bundled with the app, no external font request.
- Parent gate: random factors 2 to 9, unlocked state held in memory only. Small unit test for answer checking and Bangla digit conversion.
- PWA: `vite-plugin-pwa` with `generateSW`, `outDir: "dist/client"`, `navigateFallback: null`, `registerType: "autoUpdate"`, `injectRegister: null`, network-first navigations, cache-first hashed assets. Registration from one guarded wrapper that refuses in dev, in iframes and on Lovable preview hosts, with `?sw=off` to switch it off. Manifest with portrait orientation and generated icons.
- Hosting: nothing tied to Lovable hosting; the build output stays deployable to Cloudflare from GitHub.
- Welcome "seen" flag and mute setting in localStorage; IndexedDB arrives with progress in a later step.
- AGENTS.md: record the three.js stack rule and the client-only 3D rule.

## Assumptions to confirm

- Pose set: idle, wave, happy, thinking, encouraging.
- Welcome button text "শুরু করি" and placeholder note "শীঘ্রই আসছে".
- App icon: a simple generated garden-and-light mark with no characters or faces.

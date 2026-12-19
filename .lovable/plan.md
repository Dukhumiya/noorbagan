# Premium polish pass 1

Goal: raise every screen to a calm, premium children's-app quality. No new features, no new sounds, no new pages, no new libraries, no database changes. Every rule in Project Knowledge stays as it is.

## 1. Design system

- One token set in the app's single style file: colours, radii, a three-level soft shadow scale, a spacing scale, and a Bangla type scale (display, heading, title, body, note) using Hind Siliguri 400, 500, 600 and 700. Weight 500 is added from the same self-hosted font package.
- Warm paper background: cream base with a very faint grain and a soft light from the top, drawn in CSS only (no image download).
- Shared building blocks, used on every screen in place of today's one-off styles:
  - Button: primary, soft, quiet and danger looks; child size (64px and up) and parent size.
  - Card: plain, raised, tappable.
  - Sheet: slides up from the bottom; replaces the full-screen "আগের পাঠ" list and the child profile editor.
  - Toast: short confirmations in the Parent Area only (for example "সংরক্ষণ হয়েছে"). Never in child mode.
- Contrast: every text/background pair is measured and adjusted to WCAG AA (4.5:1 text, 3:1 large text and controls). Clear focus rings for keyboard users.
- Reduce motion: when the phone asks for less motion, screens change with a plain fade, nothing sways, the garden stands still and stars simply appear.

## 2. Motion

- Spring curves written in CSS (no animation library added).
- Screen change: fade plus a short soft slide.
- Buttons and cards press down softly and spring back.
- Reward stars settle one after another with a single small shimmer, then stay still.
- Lesson progress dots grow and fill smoothly.
- Nothing flashes, shakes or loops quickly. The two fast loops in the flat (no-3D) characters, the wave and the hop, are slowed to match.

## 3. Living garden (Welcome and Child Home)

- Sky follows the phone's clock only, with fixed hours and smooth blending: dawn 5-7, day 7-15, golden afternoon 15-17:30, dusk 17:30-19, night 19-5. No location, no prayer-time claim, no countdown, no text about time.
- The sky stays a CSS gradient behind the 3D view, so it costs no triangles. The moon, the stars and the sun glow are part of that same flat layer.
- The two existing lights change colour and strength with the hour. No light is added.
- Tree crowns, bushes and flowers sway slightly; three small 3D birds cross the sky slowly; the pond gets three slow widening rings.
- The 3D view stops drawing when the tab is hidden, the screen is off, a sheet covers it, or the garden is scrolled out of view, and restarts when it returns.
- The flat fallback garden gets the same sky, moon and stars and a gentle sway.
- Lesson scenes (including the greeting scene that reuses the garden) keep steady daylight, so a lesson looks the same at any hour.

## 4. Characters

- Breathing (chest and shoulders rise slightly), a slow weight shift from foot to foot, and an occasional slow head turn to look around.
- নূর and আমিনা move out of step with each other.
- Heads stay smooth and plain: no eyes, nose, mouth or eyebrows. The flat characters get the same breathing.

## 5. Touch feel

- A short, light vibration on correct taps only: right item in a tap sequence, right answer, each water drop, the right hand, parent gate answered correctly.
- Nothing on wrong taps. No effect on phones that do not support it (iPhones do not). No sounds added.

## 6. Parent Area

- Dashboard cards rebuilt on the shared Card: শিশুর profile, অগ্রগতি, খাওয়ার সময়ের নিয়ম, শব্দ, account.
- First-time "কীভাবে কাজ করে" intro, three cards: daily lesson, real-world mission, meal time rest mode. Shown the first time after the parent gate, closed with one button, remembered on the device.
- A friendly empty state for each section (no children yet, no finished lessons yet, no pending missions).
- Sign-in screen: welcome illustration drawn in the app from the two faceless characters in the garden, clearer fields, calmer error notes.
- Parent gate restyled with the shared Button; same question and number pad.

## 7. States

- Calm skeleton loaders (slow soft pulse) on the profile picker, Child Home cards and Parent Area sections, replacing "একটু অপেক্ষা করুন…".
- Offline banner: "ইন্টারনেট নেই, তবুও শিখতে পারো", a small quiet strip on the profile picker, Child Home and Parent Area. Not shown inside a lesson or during meal rest mode.
- Friendly "page not found" and "something went wrong" screens in simple Bangla with one big button back to the garden, replacing today's small default ones.

## 8. PWA

- Polished icon set from one master drawing: 192 and 512 regular, 192 and 512 maskable with safe padding, Apple touch icon, browser tab icon.
- Branded splash: manifest colours and icon for Android, plus a short in-app opening screen (icon and "নূর বাগান" on the paper background) that fades into the first screen. Works offline.
- Install hint card in the Parent Area only, shown once and then remembered; never shown when the app is already installed.

## 3D performance budget

Budget: about 30,000 triangles a scene, one hemisphere light plus one directional light, no shadows, no post-processing, models from primitives.

Today's garden, counted from the scene code: about 4,900 for the scenery, about 4,000 for the two characters, plus reward items. This pass adds roughly 400 (three birds and three pond rings). The total stays well under half the budget. The build ends with an automatic check that fails above 30,000 triangles or when a third light or shadows appear.

Things in the brief that would exceed the budget if built the obvious way, and what I will do instead:

| Would exceed the budget | Why | What I build instead |
| --- | --- | --- |
| A glowing moon, twinkling stars, star shimmer in 3D | Glow needs post-processing (bloom) | Moon and stars in the flat sky layer; star shimmer on reward stars is CSS |
| Moonlight or a lit lantern at night | A third light | The two existing lights dim and turn cool; the lantern uses a brighter flat colour |
| Real water with reflections for the ripples | Extra render pass or heavy shader | Three flat rings that widen and fade |
| Each leaf and petal swaying on its own | Thousands of extra triangles, or about 140 objects moved every frame on a low-cost phone | Whole crowns and bushes sway; flowers sway together inside the graphics card at no per-frame cost |
| A flock of detailed birds | Triangle and draw cost | Three birds of about 30 triangles each |
| Soft shadows under the swaying trees | Shadows are not allowed | None |
| Garden drawing all the time | Battery and heat rather than triangles | Paused whenever it is not visible; stands still with reduce motion |

## Technical details

- Tokens and utilities in `src/styles.css`; shared components `Button`, `Card`, `Sheet` restyled in `src/components/ui`, `sonner` mounted once in `__root.tsx`.
- Screen transition as an enter animation on `PhoneScreen`; spring easing with CSS `linear()` and a cubic-bezier fallback.
- New plain-TypeScript rule modules with tests: `src/lib/time-of-day.ts` (hour to phase and blend) and `src/lib/haptics.ts` (correct-tap vibration guard). Idle breathing, weight shift and look-around are added to `src/game/poses.ts` (new joints: breath, headTurn, weight), shared by 3D and flat characters.
- Garden: sway through `onBeforeCompile` on the instanced flower material and group rotation for crowns; `frameloop` switched between `always` and `never` from page visibility, an IntersectionObserver and a `paused` prop; lesson scenes pass a fixed daytime phase.
- Offline state from one `useOnline` hook (`online`/`offline` events). Intro and install-hint flags in localStorage (`nb:parent-intro-seen`, `nb:install-hint-seen`); install hint uses `beforeinstallprompt` where available and plain steps elsewhere.
- Icons regenerated from one SVG; manifest gains the 192 maskable icon. The in-app splash is plain HTML/CSS in the root shell.
- No migration, no new dependency, no server functions, no change to lesson content, sync or audio.

## Build order

1. Tokens, paper background, Button, Card, Sheet, Toast; move every screen onto them; contrast pass.
2. Motion: screen change, press, stars, progress dots, reduce-motion handling.
3. Time-of-day rule and tests; sky, moon and stars; light tuning.
4. Garden life (sway, birds, ripples), pause when hidden; flat fallback parity.
5. Character breathing, weight shift, look-around (3D and flat).
6. Haptics on correct taps.
7. Parent Area: cards, intro, empty states, sign-in illustration, install hint.
8. States: skeletons, offline banner, not-found and error screens.
9. PWA icons and splash.
10. Checks: tests, phone-size walkthrough of every screen at each time of day, reduce-motion run, no-3D run, triangle and light audit, regression of the lesson and meal flows.

## Assumptions to confirm

- Fixed clock hours for the sky phases (listed above), the same all year.
- Toasts only in the Parent Area.
- The offline banner stays out of lessons and meal rest mode.
- The parent intro shows once; there is no button to reopen it.
- Lesson scenes stay in daylight.

## Cannot be checked here

Smoothness on a low-cost phone, the vibration itself, and the installed splash and icons on a real device.

# Development notes

These notes are for future sessions, human or AI. They record what was built, the decisions made and the problems hit along the way.

## Context

- **Task:** a recruitment task for AUTOFIXER.COM (Warsaw), role "Fullstack Software Engineer (AI-native)".
  - Build the driver home screen of a new product in Expo + TypeScript, using local JSON data.
  - Add a button that opens a drawer with a random text, an image and a chart.
  - Use smooth animation and haptics.
  - Time box: about 2 hours.
- **Company context:** pl.autofixer.com today is an auto-parts e-shop (VIN fitment checks, catalogue). The job ad describes a new "AI products for drivers" line. So the home screen is a car-health dashboard that links a diagnosis to buying VIN-matched parts.
- **What to deliver:**
  - repo link;
  - README with run instructions;
  - 3–5 sentences on the design decisions;
  - a 30–60 s emulator recording;
  - **the AI session export (mandatory)**;
  - a short description of the AI workflow.

## What was done (session 1, 2026-12-14)

1. **Design exploration.** Three rounds of inline mockups:
   - Round 1: A (light garage), B (dark dashboard), C (AI feed).
   - Round 2: B1, B2 and B3, three variations of B with AI text from C.
   - Round 3: three B3 hybrids. **B3·3 was chosen:** a big gauge, mini-gauges per component that drive the whole screen, an AI bubble and a parts carousel.
2. **Competitor UI research** by a sub-agent, saved in `docs/ui-research.md`. Result: teal/amber/crimson status colours, coral kept for accent only, and every status shows an icon and a word as well as a colour.
3. **Scaffold** with `create-expo-app --template blank-typescript`. That gave Expo SDK 58, RN 0.88, React 19.3 and TS 6. The template already created a git repo with an "Initial commit", plus `AGENTS.md`, `CLAUDE.md` and `.claude/settings.json` (Expo plugin).
4. **Dependencies,** installed with `npx expo install`:
   - `react-native-reanimated` 4.7
   - `react-native-worklets` 0.13
   - `react-native-gesture-handler` 3.3
   - `react-native-svg`
   - `expo-haptics`
   - `react-native-safe-area-context`
   - `@expo/vector-icons`
   - `expo-image` (unused, removed in session 3)
5. **Implementation:**
   - Home screen: `src/HomeScreen.tsx`.
   - Components: `Gauge`, `NodeRing`, `AiBubble`, `PartsCarousel`, the custom `Drawer`, `InsightSheet`, `SpendingChart`, `CarIllustration`.
   - Theme tokens: `src/theme.ts`.
   - Logic: `src/model.ts`.
6. **Verification** in the iOS Simulator (iPhone 18 Pro, Expo Go). Every interaction was checked through screenshots, taps and swipes. `npx tsc --noEmit` and `npx expo lint` both pass.
7. **README** written in English. This file and the research doc are in `docs/`.

## Gotchas and mistakes (read before changing code)

- **`npx expo install` failed with ERESOLVE before the first `npm install`.** With no local `node_modules`, npx fetched an old global `expo` (52/57) and peer resolution broke. Fix: run `npm install` first, then `npx expo install <pkgs>`.
- **Gesture Handler 3 has a new API.**
  - Use hooks: `usePanGesture({...})` instead of `Gesture.Pan()`.
  - Callbacks were renamed: `onStart` → `onActivate`, `onEnd` → `onDeactivate`.
  - `onDeactivate` and `onFinalize` no longer get a `success` argument. They get `event.canceled` instead.
  - The callbacks in `Drawer.tsx` carry explicit `'worklet'` directives.
- **Reanimated 4 changes:**
  - The Babel plugin now lives in `react-native-worklets/plugin`. `babel-preset-expo` adds it automatically, so there is **no `babel.config.js`**; don't add one.
  - To call JS from a worklet, use `scheduleOnRN(fn, ...args)` from `react-native-worklets` (it replaces `runOnJS`).
- **The React Compiler lint rules (`eslint-config-expo`) reject `sharedValue.value = x`** outside worklets ("This value cannot be modified" / react-hooks/immutability). Use **`sv.set(x)`** for writes. Reading `.value` inside `useAnimatedStyle`/`useAnimatedProps`/reactions is fine. Add shared values to effect dependency arrays.
- **Lint also rejects `setState` called synchronously inside `useEffect`.** `Drawer` derives `mounted` during render instead (`if (open && !mounted) setMounted(true)`), and the effect only starts the animation.
- **Animated number:** the gauge count-up uses the `Animated.createAnimatedComponent(TextInput)` trick with `animatedProps` `{ text, defaultValue }`. It works on iOS.
- **Expo Go dev-tools FAB:** a floating gear button covers the theme toggle in the top-right corner. Open the app with `exp://127.0.0.1:8081?__expo_disable_fab=1` to hide it, which is useful when recording the video.
- **`CI=1 npx expo start` disables reloads and watch mode.** After code changes, restart Metro (with `--clear`) and relaunch Expo Go: `xcrun simctl terminate <udid> host.exp.Exponent`, then open the `exp://` URL again.
- **The first swipe on the drawer in the simulator did nothing.** It was sent while the open spring was still running. Once the sheet settled, the swipe closed it. This is not a bug.
- **Unexplained first-launch state:** the very first launch showed "opony" selected instead of the most urgent component (oil). It did not reproduce on relaunch, so it was probably a stray simulator tap during attach. The initial selection is `mostUrgent(cars[0].components)`.
- **Haptics** are silent in the simulator and need a real device to check.

## Conventions

- UI copy is in Polish (target market). Code, comments and docs are in English.
- Indigo is for accent and interaction only. Severity colours come from `theme.status` / `theme.statusBg` and always come with `statusIcon` and `statusLabel`.
- Status thresholds are in `model.ts`: `health >= 50` is ok, `>= 25` is warn, anything lower is critical.
- Keep it in Expo Go: don't add libraries with native code that Expo Go lacks.

## Open items / next steps

- Later, listed in the README: drawer scrolling on SE-size screens, an Android pass, tests, Dynamic Type, a real icon and splash.

## Session 2 (2026-12-14): design pass, branch `design-pass`
- Accent moved from coral to indigo (`#7C8CFF` dark / `#4F5BD5` light), so warm hues now only mean severity. Prices and the AI bubble are neutral and no longer use the accent.
- `ok` is muted (`#4FB3A5` / `#2F7F77`), and critical is a truer red (`#FF4D4F` / `#D92D20`). Only critical pulses: the ring gets a halo pulse and the gauge arc gets a glow.
- Gauge: the full needle and hub were replaced with a short pointer crossing the arc, so the centre number is never struck through.
- Theme cycles System → Dark → Light and persists via `expo-sqlite/kv-store` (bundled in Expo Go). A bg-coloured overlay cross-fades on change.
- Car switcher: a tap toggle became a dropdown (`CarPicker`). Each row's icon colour and the header pulse icon use the **worst** component, not the average score (an average of 53 hid a critical oil).
- New "Najbliższy serwis" card fills the empty space under the parts.
- Gotcha: `CI=1 npx expo start` does not watch files, so restart Metro to see edits.

## Session 2b: calmer motion
- Rule: **data animates with ease-out timing (no overshoot); only physical things spring** (the drawer, press feedback, swipe). This follows Apple HIG Motion and Material 3 motion guidance.
- Rings are keyed by component id only, so switching cars morphs values from old to new instead of remounting from 0.
- The gauge uses `withTiming` 480 ms with `Easing.out(cubic)`. The per-10-points haptic ticks were removed because they were noisy on automatic changes. (Superseded in session 3: 600 ms, and the ticks are back for selections only.)
- Selection: the accent halo was replaced with a neutral `surfaceHigh` plate that slides under the selected ring (`HomeScreen`, `plateX`).
- Gauge label, AI bubble and parts use short `FadeIn`s (180–200 ms) instead of springy slide-ins.
- Chart bars grow once with ease-out, 400 ms, with a 30 ms stagger.
- Reanimated's default `reduceMotion: ReduceMotion.System` already respects the iOS "Reduce Motion" setting.
- Car picker: a 160 ms `FadeIn` with no zoom or spring, and rows arrive together, like iOS menus. The chevron rotates with timing, not a spring.

## Session 3 (2026-12-14): fixes from the independent review

A separate agent reviewed the app against Apple HIG Motion, Material 3 motion tokens and the brief. What changed:

- **Drawer.**
  - The threshold tick fires only while a finger drags (`dragging` shared value). Programmatic closes passed y > 140 and ticked: × and the backdrop gave two haptics, "mark as replaced" gave three.
  - `close({ velocity, silent })` runs once per open (`closing` guard). After the Success haptic it stays silent.
  - `onActivate` cancels the running spring and stores `startY`, so grabbing the sheet mid-animation no longer jumps it to the finger. The snap-back spring gets the finger's velocity.
  - The sheet is drawn 48 px below the screen (`OVERDRAW`), so the open spring's ~1.5% overshoot never shows a gap.
- **Motion tokens** in `theme.ts → motion`: fast 150, base 250, slow 450, gauge 600 ms, plus M3 emphasized enter/exit curves and an ease-out `data` curve. Drawer sections use `FadeInUp` 300 ms with a 50 ms stagger, moving in the sheet's direction. Chart bars start after their card appears.
- **Gauge.**
  - A `selection` haptic ticks for every 10 points the pointer passes (re-added at the user's request).
  - The arc colour is computed in the worklet from the animated value, so it changes exactly at the 25/50 thresholds.
  - The critical glow is gone: it formed a red blob at low values and was a third unsynchronised loop.
- **Pulses.** A critical ring ripples twice (1.8 s each) and then stops. Warn and critical rings carry a status-icon badge. The drawer illustration ripples twice only when the part isn't ok.
- **Header** shows "N do sprawdzenia" / "Wszystko OK" with the worst status icon instead of "stan 53" next to a red icon.
- **Data consistency.** Overrides apply to the whole fleet, so the car picker shows the same counts after "mark as replaced". `serviceIntervalKm` replaces the hard-coded 15 000 km. The CTA is disabled once a part is at 100.
- **Small fixes.**
  - The AI bubble cycles through the part's tips on tap, so `tips[1]` is used. Its exiting animation is removed, so two bubbles never stack.
  - The theme cycle skips a step that wouldn't change the screen.
  - The car picker root is the animated layer, so its exit fade actually plays.
  - Haptics are aligned: no Rigid, and the picker gives a haptic on open only.
  - Chart total reads `/ {data.length} mies.`
- **Accessibility.** The gauge is a labelled `progressbar`. Rings, service rows and bars have roles and selected state. The sheet has `accessibilityViewIsModal`.
- `expo-image` removed: it was unused.
- Known and left: the drawer doesn't scroll on iPhone SE-size screens; there is no Android pass (Menlo, BackHandler). Both are listed in the README.

## Session 3b: collapsing header

- Scrolling used to take the car switcher and the theme button off screen. This now follows the iOS large-title pattern. The large header scrolls with the content, and a compact bar (car name ⌄, status icon + count, theme button) fades in at the top.
- The fade is driven by `useAnimatedScrollHandler` → `scrollY`, interpolated over 24–54 pt, so there is no timer. `useAnimatedReaction` flips a `compact` state only at the threshold, which toggles the bar's `pointerEvents` and accessibility visibility and anchors the car picker under whichever header is visible.

## Session 4: fixes from the second review (against the brief)

- **Wrong part after switching cars.** `pickCar` picked the most urgent part from the raw `cars`, so a part marked as replaced (100%) could open again. It now uses `fleet`, which has the overrides applied.
- **Drawer.**
  - `close()` stops the drag (`dragging = false`) and `onUpdate` ignores events while closing. Before, a second finger could close the sheet mid-drag: the first finger's updates cancelled the close spring, `finish` never ran and every close path returned early, so the sheet was stuck.
  - The close spring's callback always finishes, even if interrupted.
  - Past the 140 px release point, a flick back up (velocity < −300) cancels the dismiss.
  - The pan is vertical only (`activeOffsetY ±10`, `failOffsetX ±20`), so sideways swipes and slightly moving taps reach the content.
  - When the parent sets `open=false`, the sheet animates out instead of ignoring it.
  - `close({ then })` runs a callback after the sheet is gone. "Mark as replaced" uses it, so the sheet slides out unchanged instead of re-rendering as "W normie" / "Wymienione" mid-close. The button disables itself after the first tap.
- **Gauge ticks** take a `ticks` prop. They are off for the count-up after "mark as replaced", which already had its Success haptic, and back on with the next selection.
- **Cleanup.**
  - The car picker no longer shows the bare average score; `overallScore` was removed.
  - The disabled "Dodaj auto · wkrótce" row is gone.
  - "Najbliższy serwis" moved into `components/ServiceCard.tsx`.
  - Hook order in `HomeScreen` was tidied.
  - Template leftovers: the Expo `LICENSE` was removed, and the package name and slug are now `garage-ai`.

## Session 5: demo video

- `docs/demo.mp4`, 41 s. It was recorded with `xcrun simctl io <udid> recordVideo --codec=h264`, using a status bar override (9:41, full battery) and `?__expo_disable_fab=1`.
- It was re-encoded with ffmpeg at 720 px wide, 30 fps and CRF 23, and the idle pauses between taps were trimmed to about 2.6 s.
- Gotcha: start the recording before the first tap. Send taps one at a time with a screenshot in between; in the first attempt, taps sent in quick succession landed before the recording had started.

## Session 6: AI session export

- `docs/ai-session.md` was generated from the session's JSONL transcript in `~/.claude/projects/`. It covers my messages verbatim, Claude's visible replies and a one-line summary per tool call.
- Raw tool output, hidden reasoning and harness metadata are left out.
- Email, LAN IP, device ids and the home path are redacted. A grep for emails, IPs, tokens and UDIDs came back clean.
- The transcript in `~/.claude/projects/` starts with the session and still holds everything from before each `/compact`, so one file covers the whole session.

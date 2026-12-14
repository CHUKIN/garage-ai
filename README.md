# Garage AI: driver home screen

A recruitment task built with React Native, Expo SDK 58 and TypeScript. There is no backend; all data comes from `src/data/garage.json`.

**Demo video (iOS Simulator, 41 s):** [docs/demo.mp4](docs/demo.mp4). Haptics don't show up in a simulator recording; they are described below.

## Running it

You need Node 20+ and Xcode with an iOS Simulator. The task asks for iOS or Android, and I tested on iOS: the Simulator and a physical iPhone.

```bash
npm install
npx expo start
```

Press `i` in the terminal to open the app in the iOS Simulator. The app runs in **Expo Go**. Every library it uses (Reanimated, Gesture Handler, SVG, Haptics, SQLite kv-store) ships inside Expo Go, so no development build is needed.

- **Physical iPhone:** scan the QR code with the Expo Go app. When I did this, Expo Go asked me to sign in with the same Expo account as the CLI (`npx expo login`).
- **Android:** press `a` with an Android emulator running. It should start, but I haven't tested it (see "What I'd do next").

Haptics only work on a physical device. The simulator ignores those calls.

## What the home screen shows, and why

The app opens on the answer to a driver's first question: "Is my car OK, and what should I deal with first?" The large gauge starts on the part that needs attention most, and four rings below show oil, brake pads, battery and tyres. Tapping a ring re-drives the whole screen: the gauge, the status chip, the AI mechanic's tip and the parts list matched to the car by VIN. The screen goes from diagnosis to a concrete action, buying the right part, which I see as the core of a driver-facing Autofixer product. Severity is always shown as colour plus an icon and a word, and the header counts the parts that need checking instead of showing an average that could hide one dead battery.

## Interactions

- **Rings** select a component (`selection` haptic). A plate slides under the chosen ring.
- **The gauge** animates from its old value to the new one, with a light tick for every 10 points the pointer passes after you select a part. The arc changes colour exactly when it crosses a status threshold.
- **The AI bubble** shows the next tip for the part when tapped.
- **The car name** opens a dropdown with both cars from the JSON file. Each row previews how many parts need checking, and picking a car recomputes the screen.
- **"Najbliższy serwis"** lists the two parts with the least distance left. Tapping one selects it.
- **Collapsing header** (the iOS large-title pattern): the big car name scrolls away with the content, and a compact bar with the car switcher, a status count and the theme button fades in, driven by the scroll position.
- **The theme button** cycles system → dark → light. The choice is saved on the device and the theme cross-fades.
- **"Zapytaj mechanika AI"** opens a bottom drawer with:
  - a random tip of the day, different on every open;
  - an SVG car illustration with the selected part marked (it ripples twice if the part needs attention);
  - a spending bar chart: bars grow after the card appears, and tapping a bar shows its value with a haptic;
  - a short staggered entry of each section;
  - several ways to close it: drag down, tap the backdrop, or tap ×. A drag can catch the sheet mid-animation. It rubber-bands past the top, ticks when you pass the release point, and hands the finger's velocity to the spring;
  - "Oznacz jako wymienione" (mark as replaced): one success haptic, the drawer closes unchanged, and then the gauge counts up to 100 and the header count drops.

The UI copy is in Polish, because the product is for the Polish market.

## Motion and haptics

I followed Apple HIG (Motion) and Material 3 (easing and duration tokens), with the tokens kept in `theme.ts → motion`:

- **Physical things spring.** The drawer and press feedback use springs. Data never bounces: the gauge, the rings, the chart and the selection plate use ease-out timing (150 / 250 / 450 / 600 ms) and animate from the old value, never from zero.
- **Motion points, it doesn't decorate.** No endless loops: a critical part ripples twice and then the badge and colour carry the state.
- **Haptics match the action.** `selection` for picking, `impact` for opening and closing the drawer and for the release-point tick, `notification(Success)` for "mark as replaced". The gauge ticks once per 10 points while it sweeps after a selection. After Success the close and the count-up stay silent, so one action gets one haptic.
- **Reduce Motion is respected.** Reanimated 4's `withTiming`, `withSpring`, `withRepeat` and layout animations all default to `ReduceMotion.System`.

## Status colours

These come from a review of car-owner apps (Tesla, Ford, Volvo, BMW, Toyota, Carly; see `docs/ui-research.md`):

| Status | Dark | Light | Icon |
|---|---|---|---|
| OK (`W normie`) | `#4FB3A5` | `#2F7F77` | check circle |
| Service soon (`Wkrótce serwis`) | `#FBBF24` | `#B45F00` | triangle |
| Needs attention (`Wymaga uwagi`) | `#FF4D4F` | `#D92D20` | exclamation |

The indigo accent (`#7C8CFF` / `#4F5BD5`) is for brand and interaction only. It sits outside the warm hues, so warm colours only ever mean "needs attention". The OK colour is muted on purpose: healthy parts stay quiet.

## Structure

```
App.tsx                      providers: gestures, safe area, theme mode (persisted) + cross-fade
src/HomeScreen.tsx           home screen and state logic
src/model.ts                 types, status from data, service intervals, random tips
src/theme.ts                 colour tokens (dark/light) and motion tokens
src/data/garage.json         sample data
src/components/Gauge.tsx     hero gauge (SVG + Reanimated, count-up, haptic ticks)
src/components/Drawer.tsx    custom bottom sheet (Gesture Handler 3 + Reanimated 4)
src/components/...           NodeRing, AiBubble, CarPicker, PartsCarousel, ServiceCard, InsightSheet, SpendingChart, CarIllustration
```

I wrote the bottom sheet myself instead of using `@gorhom/bottom-sheet`. That gives full control over the spring, the haptics and the staggered content entry, with no risk of incompatibility with Reanimated 4 and Gesture Handler 3.

## AI workflow

I used Claude Code (desktop app) for the whole session:
- analysing the job offer and the company site;
- three rounds of design variants as inline mockups;
- competitor UI research by a sub-agent, run in parallel with coding;
- scaffolding and implementation;
- verification in the iOS Simulator (screenshots, taps, swipes) and on a physical iPhone;
- two independent reviews by a separate agent: one against Apple HIG Motion, Material 3 motion tokens and the brief, one against the brief alone. I then fixed what they found, for example double haptics on close, the sheet jumping to the finger, a sheet that could get stuck with two fingers, and the wrong part selected after switching cars.

Library docs for Reanimated 4 and Gesture Handler 3 were checked through Context7, because their APIs changed (`usePanGesture`, `onActivate`/`onDeactivate`, `.set()`).

**What I did myself.** The AI wrote most of the code; the product and UX decisions were mine:
- I chose between the design variants it offered, and added ideas of my own: a dropdown car picker instead of a toggle, calmer motion when switching cars, the gauge ticking haptically through its divisions, and a header that stays reachable while scrolling.
- I ran the app on my own iPhone to check how it actually feels: the haptics, the drawer gestures and how responsive everything is. The simulator can't show any of that.
- I judged every screen by my own experience as a driver and a phone user: how I would want to use this app myself. Where the code didn't match that expectation, for example the bouncy car list or the endlessly pulsing battery, I asked for changes until it did.

Session export: [docs/ai-session.md](docs/ai-session.md). Development notes and gotchas: [docs/dev-notes.md](docs/dev-notes.md).

## What I'd do next

- Real data from OBD/VIN and a .NET backend; an AI mechanic chat (LLM with tool use over the parts catalogue).
- Small screens: make the drawer content scroll on iPhone SE-size devices (today it is sized for 6.1"+ phones).
- Android pass: a monospace font fallback (`Menlo` is iOS-only) and the hardware back button closing the drawer.
- Tests: Jest for the status logic in `model.ts`, Maestro e2e for the drawer.
- Accessibility: Dynamic Type for the gauge number; Reduce Motion could swap the drawer slide for a cross-fade.
- A real app icon and splash screen.

# Garage AI: driver home screen

A recruitment task built with React Native, Expo SDK 58 and TypeScript. There is no backend; all data comes from `src/data/garage.json`.

<!-- TODO: link to the emulator screen recording -->

## Running it

You need Node 20+ and Xcode with an iOS Simulator (or Android Studio with an emulator).

```bash
npm install
npx expo start
```

Press `i` for iOS or `a` for Android in the terminal. The app runs in **Expo Go**. Every library it uses (Reanimated, Gesture Handler, SVG, Haptics) ships inside Expo Go, so no development build is needed.

Haptics only work on a physical device. The simulator ignores those calls.

## What the home screen shows, and why

The app opens on an answer to the driver's first question: "Is my car OK, and what should I deal with first?" A large gauge shows the condition of the component that needs attention most. Under it are four mini-gauges for oil, brake pads, battery and tyres. Tapping one re-drives the whole screen: the needle springs to the new value, the status colour changes, and the AI mechanic's comment and the VIN-matched parts list update. The screen links a diagnosis to a concrete action, buying the right part, which I see as the core of a driver-facing Autofixer product. The dark theme takes its cue from a car dashboard. A light theme is available from a toggle in the header.

## Interactions

- **Mini-gauges** select a component, with a `selection` haptic. The big needle ticks haptically every 10 points.
- **The car name** switches between the two cars in the JSON file, and the whole screen is recomputed from data.
- **"Zapytaj mechanika AI"** opens a bottom drawer with:
  - a random tip of the day, different on every open;
  - an SVG car illustration with a pulsing dot on the selected component;
  - a spending bar chart (bars grow in a cascade; tap a bar for its value, with a haptic);
  - staggered spring entry of each section;
  - several ways to close it: drag down (rubber band, velocity threshold, a haptic tick when you pass the release point), tap the backdrop, or tap ×;
  - "Oznacz jako wymienione" (mark as replaced): success haptic, the drawer closes, the needle springs to 100 and the car's overall score goes up.
- **Sun/moon** switches between the dark and light themes.

The UI copy is in Polish, because the product is for the Polish market.

## Status colours

These come from a review of car-owner apps (Tesla, Ford, Volvo, BMW, Toyota, Carly; see `docs/ui-research.md`):

| Status | Dark | Light | Icon |
|---|---|---|---|
| OK (`W normie`) | `#2DD4BF` | `#0F766E` | check circle |
| Service soon (`Wkrótce serwis`) | `#FBBF24` | `#A15C00` | triangle |
| Needs attention (`Wymaga uwagi`) | `#FF5C7A` | `#C41E3A` | exclamation |

Coral (`#FF7A5C` / `#E0553A`) is kept for brand and interaction only, never for errors. Every status also carries an icon and a word, so it never relies on colour alone (colour-blind users).

## Structure

```
App.tsx                      providers: gestures, safe area, theme
src/HomeScreen.tsx           home screen and state logic
src/model.ts                 types, status from data, random tips
src/theme.ts                 colour tokens (dark/light)
src/data/garage.json         sample data
src/components/Gauge.tsx     hero gauge (SVG + Reanimated, count-up, haptic ticks)
src/components/Drawer.tsx    custom bottom sheet (Gesture Handler 3 + Reanimated 4)
src/components/...           NodeRing, AiBubble, PartsCarousel, InsightSheet, SpendingChart, CarIllustration
```

I wrote the bottom sheet myself instead of using `@gorhom/bottom-sheet`. That gives full control over the spring, the haptic at the dismiss threshold and the staggered content entry, with no risk of incompatibility with Reanimated 4 and Gesture Handler 3.

## AI workflow

<!-- TODO: rewrite in your own words -->
I used Claude Code (desktop app) for the whole session:
- analysing the job offer and the company site;
- three rounds of design variants as inline mockups;
- competitor UI research by a sub-agent, run in parallel with coding;
- scaffolding and implementation;
- verification in the iOS Simulator (screenshots, taps, swipes).

Library docs for Reanimated 4 and Gesture Handler 3 were checked through Context7, because their APIs changed (`usePanGesture`, `onDeactivate`, `.set()`). What I checked and fixed myself: …

Session export: `docs/ai-session.md`. Development notes and gotchas: `docs/dev-notes.md`.

## What I'd do next

- Real data from OBD/VIN and a .NET backend; an AI mechanic chat (LLM with tool use over the parts catalogue).
- Persist the theme and state (`AsyncStorage`), plus a "follow system" theme option.
- Swipe between cars (a pager) instead of tapping the name.
- Tests: Jest for the status logic in `model.ts`, Maestro e2e for the drawer.
- Accessibility: respect `reduceMotion`, dynamic type, VoiceOver labels for the gauge.

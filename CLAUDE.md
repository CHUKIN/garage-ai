# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

This is a recruitment task: a single-screen "car health" home screen for drivers. It runs on Expo SDK 58, RN 0.88, React 19.3, TypeScript, Reanimated 4, Gesture Handler 3 and react-native-svg. It has no backend, no auth and no navigation; all data comes from `src/data/garage.json`. Read `docs/dev-notes.md` before changing code: it records the decisions made, the gotchas and the open items.

Exceptions to AGENTS.md: this app has **no Expo Router** (it is a single screen, with `App.tsx` as the entry) and it must keep running in **Expo Go**. Don't add libraries with native code that Expo Go doesn't bundle.

## Commands

```bash
npm install                      # before any `npx expo install`; without it, npx fetches a stale global expo and fails with ERESOLVE
npx expo start                   # dev server; press i for the iOS Simulator
npx tsc --noEmit                 # typecheck
npx expo lint                    # ESLint (eslint-config-expo, including React Compiler rules)
```

There are no tests yet. For a clean recording without Expo Go's dev-tools button, open `exp://127.0.0.1:8081?__expo_disable_fab=1`.

## Architecture

- **`App.tsx`** wraps the app in `GestureHandlerRootView`, `SafeAreaProvider` and `ThemeContext`. Dark/light theme state lives here, and components read it through `useTheme()`.
- **`src/model.ts`** holds the domain layer:
  - JSON types;
  - `statusOf(health)`: `>=50` is ok, `>=25` is warn, lower is critical;
  - `statusLabel` / `statusIcon`;
  - `mostUrgent`, `serviceIntervalKm`, and `pickRandom`, which avoids repeating the previous pick.
- **`src/HomeScreen.tsx`** owns all screen state:
  - the selected car index;
  - the selected component, which starts on the most urgent one;
  - a `serviced` override map keyed `carId:componentId`, which sets health to 100 after "mark as replaced";
  - the drawer's open state and its random insight.

  Everything else is presentational and driven by props. Selecting a component re-drives the gauge, the status chip, the AI bubble and the parts carousel.
- **`src/components/Drawer.tsx`** is a hand-written bottom sheet, deliberately not `@gorhom/bottom-sheet`:
  - It stays mounted only while open.
  - Its children are a render function that receives `close`, so content can run the closing animation before unmount.
  - Content inside it uses staggered `entering` animations, which replay on every open.
- **`src/theme.ts`** defines the `dark` and `light` token sets. `App.tsx` picks one from a `system | dark | light` mode that is persisted with `expo-sqlite/kv-store`:
  - The indigo `accent` is for brand and interaction only.
  - Severity colours always come from `theme.status[...]` / `theme.statusBg[...]` and are always shown with `statusIcon` and `statusLabel`, never colour alone.

## Reanimated 4 / Gesture Handler 3 rules (lint enforces some)

- **Writing shared values:** use `sv.set(x)` outside worklets, because `sv.value = x` fails the React Compiler lint. Reading `.value` inside `useAnimatedStyle`/`useAnimatedProps`/`useAnimatedReaction` is fine. Put shared values in effect dependency arrays.
- **Calling JS from a worklet:** use `scheduleOnRN(fn, ...args)` from `react-native-worklets`.
- **Gesture Handler 3 hooks API:** use `usePanGesture({ onUpdate, onDeactivate })` (not `Gesture.Pan()` or `onEnd`), and mark callbacks with `'worklet'`.
- **No `babel.config.js`:** `babel-preset-expo` already adds the worklets plugin.
- **No synchronous `setState` in `useEffect`:** lint rejects it, so derive the state during render instead (see `Drawer`'s `mounted`).

## Conventions

- UI copy is in Polish, the target market. Code, comments and docs are in English.
- Haptics: `selection` for picking, `impact` for opening and closing the drawer and for the threshold tick, `notification(Success)` for completing an action. Haptics are silent in the simulator.

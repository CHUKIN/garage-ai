import { useMemo, useState } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Storage from 'expo-sqlite/kv-store';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HomeScreen } from './src/HomeScreen';
import { dark, light, motion, ThemeContext, ThemeMode } from './src/theme';

const MODE_KEY = 'themeMode';
const ORDER: ThemeMode[] = ['system', 'dark', 'light'];

function readMode(): ThemeMode {
  const saved = Storage.getItemSync(MODE_KEY);
  return saved === 'dark' || saved === 'light' || saved === 'system' ? saved : 'system';
}

export default function App() {
  const scheme = useColorScheme();
  const [mode, setMode] = useState<ThemeMode>(readMode);
  const isDark = mode === 'system' ? scheme !== 'light' : mode === 'dark';
  const theme = isDark ? dark : light;

  // Cross-fade: an overlay in the previous background colour fades out over the new theme.
  const [fadeColor, setFadeColor] = useState(theme.bg);
  const fade = useSharedValue(0);
  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.value }));

  const value = useMemo(
    () => ({
      theme,
      mode,
      cycle: () => {
        // Skip a step that wouldn't change what's on screen (e.g. system→dark when
        // the system is already dark), so every tap visibly does something.
        const resolve = (m: ThemeMode) => (m === 'system' ? scheme !== 'light' : m === 'dark');
        let next = ORDER[(ORDER.indexOf(mode) + 1) % ORDER.length];
        if (resolve(next) === isDark) next = ORDER[(ORDER.indexOf(next) + 1) % ORDER.length];
        setFadeColor(theme.bg);
        fade.set(1);
        fade.set(withTiming(0, { duration: motion.base, easing: motion.data }));
        setMode(next);
        Storage.setItemSync(MODE_KEY, next);
      },
    }),
    [theme, mode, fade, scheme, isDark],
  );

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeContext.Provider value={value}>
          <HomeScreen />
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: fadeColor }, fadeStyle]} />
          <StatusBar style={isDark ? 'light' : 'dark'} />
        </ThemeContext.Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

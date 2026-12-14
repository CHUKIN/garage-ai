import { useMemo, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HomeScreen } from './src/HomeScreen';
import { dark, light, ThemeContext } from './src/theme';

export default function App() {
  const [isDark, setIsDark] = useState(true);
  const value = useMemo(() => ({ theme: isDark ? dark : light, toggle: () => setIsDark((d) => !d) }), [isDark]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeContext.Provider value={value}>
          <HomeScreen />
          <StatusBar style={isDark ? 'light' : 'dark'} />
        </ThemeContext.Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

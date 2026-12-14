import { createContext, useContext } from 'react';
import { Easing } from 'react-native-reanimated';

export type Status = 'ok' | 'warn' | 'critical';
export type ThemeMode = 'system' | 'dark' | 'light';

export type Theme = {
  dark: boolean;
  bg: string;
  surface: string;
  surfaceHigh: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  onAccent: string;
  bubbleBg: string;
  bubbleText: string;
  track: string;
  backdrop: string;
  status: Record<Status, string>;
  statusBg: Record<Status, string>;
};

// Indigo accent sits outside the warm hue range, so warm colours only ever mean
// "something needs attention". `ok` is deliberately muted: healthy parts stay
// quiet and warn/critical carry the visual weight.
export const dark: Theme = {
  dark: true,
  bg: '#0F1115',
  surface: '#1A1D23',
  surfaceHigh: '#23272F',
  border: '#2A2E36',
  text: '#F1EFE8',
  textSecondary: '#B4B2A9',
  textMuted: '#888780',
  accent: '#7C8CFF',
  onAccent: '#0B0F2E',
  bubbleBg: '#1B1E2E',
  bubbleText: '#E6E8F5',
  track: '#2A2E36',
  backdrop: 'rgba(0,0,0,0.6)',
  status: { ok: '#4FB3A5', warn: '#FBBF24', critical: '#FF4D4F' },
  statusBg: { ok: '#132624', warn: '#33270B', critical: '#3A1416' },
};

export const light: Theme = {
  dark: false,
  bg: '#F6F7F9',
  surface: '#FFFFFF',
  surfaceHigh: '#EEF0F3',
  border: '#E3E5E9',
  text: '#16181D',
  textSecondary: '#5F5E5A',
  textMuted: '#888780',
  accent: '#4F5BD5',
  onAccent: '#FFFFFF',
  bubbleBg: '#EEF0FF',
  bubbleText: '#22264D',
  track: '#E3E5E9',
  backdrop: 'rgba(15,17,21,0.35)',
  status: { ok: '#2F7F77', warn: '#B45F00', critical: '#D92D20' },
  statusBg: { ok: '#E4F2F0', warn: '#FBF0DC', critical: '#FDE7E5' },
};

export const ThemeContext = createContext<{ theme: Theme; mode: ThemeMode; cycle: () => void }>({
  theme: dark,
  mode: 'system',
  cycle: () => {},
});

export const useTheme = () => useContext(ThemeContext);

export const mono = { fontFamily: 'Menlo', fontVariant: ['tabular-nums' as const] };

// Motion tokens, after Material 3 (duration short4 / medium1 / long1 and the
// emphasized easing pair). Data moves with `data` (ease-out, no overshoot);
// only physical things (drawer, press) use springs.
export const motion = {
  fast: 150,
  base: 250,
  slow: 450,
  gauge: 600,
  enter: Easing.bezier(0.05, 0.7, 0.1, 1),
  exit: Easing.bezier(0.3, 0, 0.8, 0.15),
  data: Easing.out(Easing.cubic),
};

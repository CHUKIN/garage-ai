import { createContext, useContext } from 'react';

export type Status = 'ok' | 'warn' | 'critical';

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

// Coral is reserved for brand and interaction (needle, CTA, selection).
// Severity uses teal / amber / crimson so it never reads as "just the accent".
export const dark: Theme = {
  dark: true,
  bg: '#0F1115',
  surface: '#1A1D23',
  surfaceHigh: '#23272F',
  border: '#2A2E36',
  text: '#F1EFE8',
  textSecondary: '#B4B2A9',
  textMuted: '#888780',
  accent: '#FF7A5C',
  onAccent: '#2A0E06',
  bubbleBg: '#3A1A10',
  bubbleText: '#FAECE7',
  track: '#2A2E36',
  backdrop: 'rgba(0,0,0,0.6)',
  status: { ok: '#2DD4BF', warn: '#FBBF24', critical: '#FF5C7A' },
  statusBg: { ok: '#0F2F2B', warn: '#33270B', critical: '#3A1420' },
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
  accent: '#E0553A',
  onAccent: '#FFFFFF',
  bubbleBg: '#FCEDE7',
  bubbleText: '#5A2212',
  track: '#E3E5E9',
  backdrop: 'rgba(15,17,21,0.35)',
  status: { ok: '#0F766E', warn: '#A15C00', critical: '#C41E3A' },
  statusBg: { ok: '#E1F5F2', warn: '#FBF0DC', critical: '#FBE5E9' },
};

export const ThemeContext = createContext<{ theme: Theme; toggle: () => void }>({
  theme: dark,
  toggle: () => {},
});

export const useTheme = () => useContext(ThemeContext);

export const mono = { fontFamily: 'Menlo', fontVariant: ['tabular-nums' as const] };

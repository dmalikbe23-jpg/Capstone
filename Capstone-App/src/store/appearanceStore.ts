import { create } from 'zustand';
import { Platform } from 'react-native';

export type AppearanceMode = 'dark' | 'light' | 'system';
export type ResolvedAppearance = 'dark' | 'light';

const STORAGE_KEY = 'aura_appearance';

interface AppearanceState {
  mode: AppearanceMode;
  hydrated: boolean;
  setMode: (mode: AppearanceMode) => void;
  hydrate: () => void;
}

export const appearanceColors = {
  dark: {
    background: '#0A0A0A',
    surface: '#141414',
    surfaceRaised: '#1E1E1E',
    textPrimary: '#F5F5F0',
    textSecondary: '#8A8A8A',
    textTertiary: '#4A4A4A',
    border: '#2A2A2A',
  },
  light: {
    background: '#F7F4EE',
    surface: '#FFFFFF',
    surfaceRaised: '#EEE9DF',
    textPrimary: '#171512',
    textSecondary: '#625E57',
    textTertiary: '#918B82',
    border: '#D8D1C5',
  },
} as const;

function saveMode(mode: AppearanceMode) {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.setItem(STORAGE_KEY, mode);
  }
}

export const useAppearanceStore = create<AppearanceState>((set) => ({
  mode: 'system',
  hydrated: false,
  setMode: (mode) => {
    saveMode(mode);
    set({ mode });
  },
  hydrate: () => {
    const stored =
      Platform.OS === 'web'
        ? globalThis.localStorage?.getItem(STORAGE_KEY)
        : null;
    const mode =
      stored === 'dark' || stored === 'light' || stored === 'system'
        ? stored
        : 'system';
    set({ mode, hydrated: true });
  },
}));


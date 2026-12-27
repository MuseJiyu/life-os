import React, { createContext, useContext, useMemo } from 'react';
import { ColorPalette, DARK_ATMOSPHERE, DARK_PALETTE, DomainMood, LIGHT_ATMOSPHERE, LIGHT_PALETTE } from './tokens';
import { useSettingsStore } from '@/store/settingsStore';

interface ThemeContextValue {
  colors: ColorPalette;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  colors: DARK_PALETTE,
  isDark: true,
});

const DomainMoodContext = createContext<DomainMood>('default');

export function DomainMoodProvider({ mood, children }: { mood: DomainMood; children: React.ReactNode }) {
  return <DomainMoodContext.Provider value={mood}>{children}</DomainMoodContext.Provider>;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSettingsStore((s) => s.settings.theme);

  const value = useMemo<ThemeContextValue>(() => {
    const isDark = theme !== 'light';
    return {
      colors: isDark ? DARK_PALETTE : LIGHT_PALETTE,
      isDark,
    };
  }, [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const theme = useContext(ThemeContext);
  const mood = useContext(DomainMoodContext);
  return useMemo(() => {
    const atmosphere = (theme.isDark ? DARK_ATMOSPHERE : LIGHT_ATMOSPHERE)[mood];
    return {
      ...theme,
      colors: {
        ...theme.colors,
        accent: atmosphere.accent,
        accentSoft: atmosphere.glow,
      },
    };
  }, [theme, mood]);
}

import React, { createContext, useContext, useMemo } from 'react';
import { ColorPalette, DARK_PALETTE, LIGHT_PALETTE } from './tokens';
import { useSettingsStore } from '@/store/settingsStore';

interface ThemeContextValue {
  colors: ColorPalette;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  colors: DARK_PALETTE,
  isDark: true,
});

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
  return useContext(ThemeContext);
}

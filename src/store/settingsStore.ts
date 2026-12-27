import { create } from 'zustand';
import { AppSettings, CurrencyCode, NotificationSettings, ThemeMode } from '@/types';
import { DEFAULT_SETTINGS } from '@/database/defaults';
import {
  loadSettings,
  saveDefaultCurrency,
  saveExchangeRate,
  saveNotificationSettings,
  saveQuranDailyGoal,
  saveTheme,
} from '@/database/repositories/settingsRepo';

interface SettingsState {
  settings: AppSettings;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setTheme: (theme: ThemeMode) => Promise<void>;
  setDefaultCurrency: (currency: CurrencyCode) => Promise<void>;
  setExchangeRate: (slshPerUsd: number) => Promise<void>;
  setQuranDailyGoal: (pages: number) => Promise<void>;
  setNotifications: (notifications: NotificationSettings) => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  hydrated: false,

  hydrate: async () => {
    const loaded = await loadSettings();
    set({ settings: loaded, hydrated: true });
  },

  setTheme: async (theme) => {
    await saveTheme(theme);
    set({ settings: { ...get().settings, theme } });
  },

  setDefaultCurrency: async (defaultCurrency) => {
    await saveDefaultCurrency(defaultCurrency);
    set({ settings: { ...get().settings, defaultCurrency } });
  },

  setExchangeRate: async (exchangeRateSlshPerUsd) => {
    await saveExchangeRate(exchangeRateSlshPerUsd);
    set({ settings: { ...get().settings, exchangeRateSlshPerUsd } });
  },

  setQuranDailyGoal: async (quranDailyGoalPages) => {
    const clean = Math.max(1, Math.round(quranDailyGoalPages));
    await saveQuranDailyGoal(clean);
    set({ settings: { ...get().settings, quranDailyGoalPages: clean } });
  },

  setNotifications: async (notifications) => {
    await saveNotificationSettings(notifications);
    set({ settings: { ...get().settings, notifications } });
  },
}));

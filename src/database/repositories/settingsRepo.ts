import { getDatabase } from '../client';
import { DEFAULT_SETTINGS } from '../defaults';
import { AppSettings, CurrencyCode, NotificationSettings, ThemeMode } from '@/types';
import { nowIso } from '@/utils/dates';

interface SettingRow {
  key: string;
  value: string;
}

function safeParse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function loadSettings(): Promise<AppSettings> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<SettingRow>('SELECT key, value FROM settings;');
  const map = new Map(rows.map((r) => [r.key, r.value]));

  const themeRaw = safeParse<string>(map.get('theme'), DEFAULT_SETTINGS.theme);
  const currencyRaw = safeParse<string>(
    map.get('default_currency'),
    DEFAULT_SETTINGS.defaultCurrency
  );
  const rateRaw = safeParse<number>(
    map.get('exchange_rate_slsh_per_usd'),
    DEFAULT_SETTINGS.exchangeRateSlshPerUsd
  );
  const quranGoalRaw = safeParse<number>(
    map.get('quran_daily_goal_pages'),
    DEFAULT_SETTINGS.quranDailyGoalPages
  );
  const quranKhatmahRaw = safeParse<number>(
    map.get('quran_khatmah_pages'),
    DEFAULT_SETTINGS.quranKhatmahPages
  );
  const appLockRaw = safeParse<boolean>(
    map.get('app_lock_enabled'),
    DEFAULT_SETTINGS.appLockEnabled
  );
  const notificationsRaw = safeParse<Partial<NotificationSettings>>(
    map.get('notifications'),
    DEFAULT_SETTINGS.notifications
  );

  return {
    theme: themeRaw === 'light' ? 'light' : 'dark',
    defaultCurrency: currencyRaw === 'SLSH' ? 'SLSH' : 'USD',
    exchangeRateSlshPerUsd:
      typeof rateRaw === 'number' && Number.isFinite(rateRaw) && rateRaw > 0
        ? rateRaw
        : DEFAULT_SETTINGS.exchangeRateSlshPerUsd,
    quranDailyGoalPages:
      typeof quranGoalRaw === 'number' && Number.isFinite(quranGoalRaw) && quranGoalRaw > 0
        ? Math.round(quranGoalRaw)
        : DEFAULT_SETTINGS.quranDailyGoalPages,
    quranKhatmahPages:
      typeof quranKhatmahRaw === 'number' && Number.isFinite(quranKhatmahRaw) && quranKhatmahRaw >= 0
        ? Math.min(604, Math.round(quranKhatmahRaw))
        : DEFAULT_SETTINGS.quranKhatmahPages,
    appLockEnabled: Boolean(appLockRaw),
    notifications: {
      ...DEFAULT_SETTINGS.notifications,
      ...notificationsRaw,
      prayerTimes: {
        ...DEFAULT_SETTINGS.notifications.prayerTimes,
        ...(notificationsRaw.prayerTimes ?? {}),
      },
    },
  };
}

async function setSetting(key: string, value: unknown): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at;`,
    [key, JSON.stringify(value), nowIso()]
  );
}

export const saveTheme = (theme: ThemeMode) => setSetting('theme', theme);
export const saveDefaultCurrency = (currency: CurrencyCode) =>
  setSetting('default_currency', currency);
export const saveExchangeRate = (slshPerUsd: number) =>
  setSetting('exchange_rate_slsh_per_usd', slshPerUsd);
export const saveQuranDailyGoal = (pages: number) =>
  setSetting('quran_daily_goal_pages', Math.max(1, Math.round(pages)));
export const saveQuranKhatmahPages = (pages: number) =>
  setSetting('quran_khatmah_pages', Math.max(0, Math.min(604, Math.round(pages))));
export const saveAppLockEnabled = (enabled: boolean) =>
  setSetting('app_lock_enabled', enabled);
export const saveNotificationSettings = (notifications: NotificationSettings) =>
  setSetting('notifications', notifications);

export async function loadGettingStartedSeen(): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<SettingRow>(
    'SELECT key, value FROM settings WHERE key = ?;',
    ['getting_started_seen']
  );
  return row ? safeParse<boolean>(row.value, false) : false;
}

export const saveGettingStartedSeen = (seen: boolean) =>
  setSetting('getting_started_seen', seen);

export interface FocusSessionState {
  durationMinutes: number;
  endAtMs: number | null;
  remainingSeconds: number;
  ongoingNotificationId: string | null;
  completionNotificationId: string | null;
}

export async function loadFocusSession(): Promise<FocusSessionState | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<SettingRow>(
    'SELECT key, value FROM settings WHERE key = ?;',
    ['focus_session']
  );
  if (!row) return null;
  try {
    const value = JSON.parse(row.value) as Partial<FocusSessionState>;
    if (![25, 45, 60].includes(value.durationMinutes ?? 0)) return null;
    return {
      durationMinutes: value.durationMinutes!,
      endAtMs: typeof value.endAtMs === 'number' ? value.endAtMs : null,
      remainingSeconds: typeof value.remainingSeconds === 'number' ? Math.max(0, value.remainingSeconds) : 0,
      ongoingNotificationId: typeof value.ongoingNotificationId === 'string' ? value.ongoingNotificationId : null,
      completionNotificationId: typeof value.completionNotificationId === 'string' ? value.completionNotificationId : null,
    };
  } catch {
    return null;
  }
}

export const saveFocusSession = (session: FocusSessionState | null) =>
  setSetting('focus_session', session);

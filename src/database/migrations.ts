import type { SQLiteDatabase } from 'expo-sqlite';
import { CURRENT_SCHEMA_VERSION, SCHEMA_V1_STATEMENTS } from './schema';
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from './defaults';
import { nowIso } from '@/utils/dates';

interface VersionRow {
  user_version: number;
}

/**
 * Runs forward-only migrations tracked by SQLite PRAGMA user_version.
 * Seeds only pure taxonomy (default finance categories) and default settings
 * — never inserts fake transactions, habits, tasks, prayers, or journal entries.
 */
export async function runMigrations(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<VersionRow>('PRAGMA user_version;');
  let currentVersion = row?.user_version ?? 0;

  if (currentVersion < 1) {
    await db.withTransactionAsync(async () => {
      for (const stmt of SCHEMA_V1_STATEMENTS) {
        await db.execAsync(stmt);
      }

      const ts = nowIso();
      const defaultPairs: Array<[string, string]> = [
        ['theme', JSON.stringify(DEFAULT_SETTINGS.theme)],
        ['default_currency', JSON.stringify(DEFAULT_SETTINGS.defaultCurrency)],
        ['exchange_rate_slsh_per_usd', JSON.stringify(DEFAULT_SETTINGS.exchangeRateSlshPerUsd)],
        ['quran_daily_goal_pages', JSON.stringify(DEFAULT_SETTINGS.quranDailyGoalPages)],
        ['notifications', JSON.stringify(DEFAULT_SETTINGS.notifications)],
      ];

      for (const [key, value] of defaultPairs) {
        await db.runAsync(
          `INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?);`,
          [key, value, ts]
        );
      }

      for (const cat of DEFAULT_CATEGORIES) {
        await db.runAsync(
          `INSERT OR IGNORE INTO categories (id, name, type, icon, color) VALUES (?, ?, ?, ?, ?);`,
          [cat.id, cat.name, cat.type, cat.icon, cat.color]
        );
      }

      await db.execAsync(`PRAGMA user_version = ${CURRENT_SCHEMA_VERSION};`);
    });
    currentVersion = 1;
  }

  // Future schema migrations (v2, v3, ...) go here sequentially:
  // if (currentVersion < 2) { ... }
  void currentVersion;
}

/**
 * Restores default settings and default finance categories after a full wipe.
 */
export async function reseedDefaultsOnly(db: SQLiteDatabase): Promise<void> {
  const ts = nowIso();
  const defaultPairs: Array<[string, string]> = [
    ['theme', JSON.stringify(DEFAULT_SETTINGS.theme)],
    ['default_currency', JSON.stringify(DEFAULT_SETTINGS.defaultCurrency)],
    ['exchange_rate_slsh_per_usd', JSON.stringify(DEFAULT_SETTINGS.exchangeRateSlshPerUsd)],
    ['quran_daily_goal_pages', JSON.stringify(DEFAULT_SETTINGS.quranDailyGoalPages)],
    ['notifications', JSON.stringify(DEFAULT_SETTINGS.notifications)],
  ];

  for (const [key, value] of defaultPairs) {
    await db.runAsync(
      `INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, ?);`,
      [key, value, ts]
    );
  }

  for (const cat of DEFAULT_CATEGORIES) {
    await db.runAsync(
      `INSERT OR IGNORE INTO categories (id, name, type, icon, color) VALUES (?, ?, ?, ?, ?);`,
      [cat.id, cat.name, cat.type, cat.icon, cat.color]
    );
  }
}

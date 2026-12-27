import type { SQLiteDatabase } from 'expo-sqlite';
import { SCHEMA_V1_STATEMENTS, SCHEMA_V2_STATEMENTS } from './schema';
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

      await db.execAsync(`PRAGMA user_version = 1;`);
    });
    currentVersion = 1;
  }

  if (currentVersion < 2) {
    await db.withTransactionAsync(async () => {
      for (const stmt of SCHEMA_V2_STATEMENTS) {
        await db.execAsync(stmt);
      }

      const cols = await db.getAllAsync<{ name: string }>('PRAGMA table_info(journal_entries);');
      const colNames = new Set(cols.map((c) => c.name));
      if (!colNames.has('title')) {
        await db.execAsync(`ALTER TABLE journal_entries ADD COLUMN title TEXT NOT NULL DEFAULT '';`);
      }
      if (!colNames.has('tag')) {
        await db.execAsync(`ALTER TABLE journal_entries ADD COLUMN tag TEXT NOT NULL DEFAULT '';`);
      }

      const ts = nowIso();
      await db.runAsync(
        `INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?);`,
        ['app_lock_enabled', JSON.stringify(DEFAULT_SETTINGS.appLockEnabled), ts]
      );
      await db.runAsync(
        `INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?);`,
        ['quran_khatmah_pages', JSON.stringify(DEFAULT_SETTINGS.quranKhatmahPages), ts]
      );

      await db.execAsync(`PRAGMA user_version = 2;`);
    });
    currentVersion = 2;
  }

  if (currentVersion < 3) {
    await db.withTransactionAsync(async () => {
      const cols = await db.getAllAsync<{ name: string }>('PRAGMA table_info(habits);');
      if (!cols.some((column) => column.name === 'habit_group')) {
        await db.execAsync(
          `ALTER TABLE habits ADD COLUMN habit_group TEXT NOT NULL DEFAULT 'daily' CHECK(habit_group IN ('core', 'daily'));`
        );
      }
      await db.execAsync(`PRAGMA user_version = 3;`);
    });
    currentVersion = 3;
  }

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
    ['quran_khatmah_pages', JSON.stringify(DEFAULT_SETTINGS.quranKhatmahPages)],
    ['app_lock_enabled', JSON.stringify(DEFAULT_SETTINGS.appLockEnabled)],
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

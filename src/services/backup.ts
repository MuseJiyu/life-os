import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { getDatabase } from '@/database/client';
import { ALL_BACKUP_TABLES, CURRENT_SCHEMA_VERSION } from '@/database/schema';
import { reseedDefaultsOnly } from '@/database/migrations';
import { COLUMN_DEFAULTS, isTableOptionalForVersion, valueForColumn } from '@/database/backupCompat';
import { BackupPayload } from '@/types';
import { isValidDateKey, todayKey } from '@/utils/dates';

const TABLE_COLUMNS: Record<(typeof ALL_BACKUP_TABLES)[number], readonly string[]> = {
  settings: ['key', 'value', 'updated_at'],
  habits: [
    'id',
    'title',
    'description',
    'frequency',
    'habit_group',
    'target_count',
    'color',
    'icon',
    'is_archived',
    'created_at',
    'updated_at',
  ],
  habit_logs: ['id', 'habit_id', 'date', 'status', 'note', 'updated_at'],
  categories: ['id', 'name', 'type', 'icon', 'color'],
  transactions: [
    'id',
    'type',
    'currency',
    'amount_minor',
    'category_id',
    'title',
    'note',
    'date',
    'created_at',
    'updated_at',
  ],
  budgets: ['id', 'currency', 'category_id', 'month_key', 'limit_minor', 'created_at'],
  transaction_templates: [
    'id',
    'title',
    'type',
    'currency',
    'amount_minor',
    'category_id',
    'note',
    'created_at',
  ],
  savings_goals: [
    'id',
    'title',
    'currency',
    'target_minor',
    'current_minor',
    'deadline',
    'note',
    'created_at',
    'updated_at',
  ],
  savings_contributions: ['id', 'goal_id', 'amount_minor', 'date', 'note', 'created_at'],
  prayer_logs: ['id', 'date', 'prayer_name', 'status', 'updated_at'],
  quran_sessions: ['id', 'date', 'pages_read', 'reference', 'duration_minutes', 'notes', 'created_at'],
  tasks: [
    'id',
    'title',
    'description',
    'priority',
    'due_date',
    'is_completed',
    'completed_at',
    'top_three_date',
    'created_at',
    'updated_at',
  ],
  decisions: [
    'id',
    'title',
    'situation',
    'options',
    'consequences',
    'chosen_option',
    'reason',
    'expected_outcome',
    'actual_outcome',
    'lessons_learned',
    'status',
    'decided_at',
    'reviewed_at',
    'created_at',
    'updated_at',
  ],
  journal_entries: [
    'id',
    'date',
    'title',
    'tag',
    'accomplished',
    'failed_to_accomplish',
    'mistakes',
    'learned',
    'improve_tomorrow',
    'created_at',
    'updated_at',
  ],
};

// Delete children before parents to satisfy foreign key constraints.
const DELETE_ORDER: readonly (typeof ALL_BACKUP_TABLES)[number][] = [
  'habit_logs',
  'savings_contributions',
  'budgets',
  'transaction_templates',
  'transactions',
  'savings_goals',
  'habits',
  'categories',
  'prayer_logs',
  'quran_sessions',
  'tasks',
  'decisions',
  'journal_entries',
  'settings',
];

// Insert parents before children to satisfy foreign key constraints.
const INSERT_ORDER: readonly (typeof ALL_BACKUP_TABLES)[number][] = [
  'settings',
  'categories',
  'habits',
  'habit_logs',
  'transactions',
  'budgets',
  'transaction_templates',
  'savings_goals',
  'savings_contributions',
  'prayer_logs',
  'quran_sessions',
  'tasks',
  'decisions',
  'journal_entries',
];

const DEVICE_ONLY_SETTING_KEYS = new Set([
  'app_lock_enabled',
  'pin_hash',
  'focus_session',
  'getting_started_seen',
]);

const NUMBER_COLUMNS: Partial<Record<(typeof ALL_BACKUP_TABLES)[number], readonly string[]>> = {
  habits: ['target_count', 'is_archived'],
  transactions: ['amount_minor'],
  budgets: ['limit_minor'],
  transaction_templates: ['amount_minor'],
  savings_goals: ['target_minor', 'current_minor'],
  savings_contributions: ['amount_minor'],
  quran_sessions: ['pages_read', 'duration_minutes'],
  tasks: ['is_completed'],
};

const NULLABLE_COLUMNS = new Set([
  'transactions.category_id',
  'transaction_templates.category_id',
  'savings_goals.deadline',
  'quran_sessions.duration_minutes',
  'tasks.due_date',
  'tasks.completed_at',
  'tasks.top_three_date',
  'decisions.reviewed_at',
]);

function assertEnum(value: unknown, allowed: readonly string[], field: string): void {
  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw new Error(`Backup contains an unsupported value for ${field}.`);
  }
}

function assertUnique(rows: Record<string, unknown>[], fields: string[], table: string): void {
  const seen = new Set<string>();
  for (const row of rows) {
    const key = JSON.stringify(fields.map((field) => row[field]));
    if (seen.has(key)) throw new Error(`Backup contains duplicate ${table} records.`);
    seen.add(key);
  }
}

export async function exportJsonBackup(): Promise<{ fileUri: string; shared: boolean }> {
  const db = await getDatabase();
  const tables = {} as BackupPayload['tables'];

  await db.withTransactionAsync(async () => {
    for (const table of ALL_BACKUP_TABLES) {
      const rows = await db.getAllAsync<Record<string, unknown>>(`SELECT * FROM ${table};`);
      tables[table] = table === 'settings'
        ? rows.filter((row) => typeof row.key === 'string' && !DEVICE_ONLY_SETTING_KEYS.has(row.key))
        : rows;
    }
  });

  const payload: BackupPayload = {
    app: 'LIFE_OS',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
  };

  const fileName = `life-os-backup-v${CURRENT_SCHEMA_VERSION}-${todayKey()}.json`;
  const file = new File(Paths.cache, fileName);
  file.write(JSON.stringify(payload, null, 2));

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Export LIFE OS Backup',
      UTI: 'public.json',
    });
  }

  return { fileUri: file.uri, shared: canShare };
}

function validateBackupPayload(raw: unknown): BackupPayload {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Selected file is not a valid JSON backup.');
  }
  const obj = raw as Partial<BackupPayload>;
  if (obj.app !== 'LIFE_OS') {
    throw new Error('This file is not a LIFE OS backup.');
  }
  if (typeof obj.schemaVersion !== 'number' || !Number.isInteger(obj.schemaVersion) || obj.schemaVersion < 1 || obj.schemaVersion > CURRENT_SCHEMA_VERSION) {
    throw new Error('Backup schema version is incompatible with this app version.');
  }
  if (typeof obj.exportedAt !== 'string' || !Number.isFinite(Date.parse(obj.exportedAt))) {
    throw new Error('Backup is missing a valid export date.');
  }
  if (!obj.tables || typeof obj.tables !== 'object') {
    throw new Error('Backup file is missing table data.');
  }
  const tables = { ...obj.tables } as Record<string, unknown>;
  for (const table of ALL_BACKUP_TABLES) {
    if (!Array.isArray(tables[table])) {
      // Backups from older app versions legitimately lack newer tables.
      if (isTableOptionalForVersion(table, obj.schemaVersion)) {
        tables[table] = [];
        continue;
      }
      throw new Error(`Backup file is missing table "${table}".`);
    }

    const rows = tables[table] as unknown[];
    for (const [index, candidate] of rows.entries()) {
      if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
        throw new Error(`Backup contains an invalid record in ${table}.`);
      }
      const row = candidate as Record<string, unknown>;
      for (const column of TABLE_COLUMNS[table]) {
        const value = row[column];
        const hasDefault = COLUMN_DEFAULTS[table]?.[column] !== undefined;
        if (value === undefined && hasDefault) continue;
        if (value === undefined || (value === null && !NULLABLE_COLUMNS.has(`${table}.${column}`))) {
          throw new Error(`Backup record ${index + 1} in ${table} is missing required information.`);
        }
        if (value === null) continue;
        if (NUMBER_COLUMNS[table]?.includes(column)) {
          if (typeof value !== 'number' || !Number.isInteger(value)) {
            throw new Error(`Backup record ${index + 1} in ${table} has an invalid number.`);
          }
        } else if (typeof value !== 'string') {
          throw new Error(`Backup record ${index + 1} in ${table} has an invalid text value.`);
        }
      }
    }
  }

  const data = tables as BackupPayload['tables'];
  for (const table of ALL_BACKUP_TABLES) {
    const primary = table === 'settings' ? 'key' : 'id';
    assertUnique(data[table], [primary], table);
  }
  assertUnique(data.habit_logs, ['habit_id', 'date'], 'habit log');
  assertUnique(data.prayer_logs, ['date', 'prayer_name'], 'prayer log');
  assertUnique(data.journal_entries, ['date'], 'journal');
  assertUnique(data.categories, ['name', 'type'], 'category');
  assertUnique(data.budgets, ['currency', 'category_id', 'month_key'], 'budget');

  for (const row of data.habits) {
    assertEnum(row.frequency, ['daily', 'weekly', 'monthly'], 'habit frequency');
    if (row.habit_group !== undefined) assertEnum(row.habit_group, ['core', 'daily'], 'habit group');
    if ((row.target_count as number) < 1 || ![0, 1].includes(row.is_archived as number)) {
      throw new Error('Backup contains an invalid habit setting.');
    }
  }
  for (const table of ['transactions', 'transaction_templates'] as const) {
    for (const row of data[table]) {
      assertEnum(row.type, ['income', 'expense'], `${table} type`);
      assertEnum(row.currency, ['USD', 'SLSH'], `${table} currency`);
      if ((row.amount_minor as number) <= 0) throw new Error('Backup contains a non-positive money amount.');
    }
  }
  for (const row of data.budgets) {
    assertEnum(row.currency, ['USD', 'SLSH'], 'budget currency');
    if ((row.limit_minor as number) <= 0) throw new Error('Backup contains a non-positive budget.');
  }
  for (const row of data.savings_goals) {
    assertEnum(row.currency, ['USD', 'SLSH'], 'savings currency');
    if ((row.target_minor as number) <= 0 || (row.current_minor as number) < 0) {
      throw new Error('Backup contains an invalid savings goal.');
    }
  }
  for (const row of data.savings_contributions) {
    if ((row.amount_minor as number) <= 0) throw new Error('Backup contains a non-positive savings contribution.');
  }
  for (const row of data.prayer_logs) {
    assertEnum(row.prayer_name, ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'], 'prayer name');
    assertEnum(row.status, ['prayed', 'missed'], 'prayer status');
  }
  for (const row of data.habit_logs) assertEnum(row.status, ['completed', 'missed'], 'habit status');
  for (const row of data.categories) assertEnum(row.type, ['income', 'expense'], 'category type');
  for (const row of data.quran_sessions) {
    if ((row.pages_read as number) <= 0 || (row.duration_minutes !== null && (row.duration_minutes as number) <= 0)) {
      throw new Error('Backup contains invalid Quran session values.');
    }
  }
  for (const row of data.tasks) {
    assertEnum(row.priority, ['low', 'medium', 'high'], 'task priority');
    if (![0, 1].includes(row.is_completed as number)) throw new Error('Backup contains an invalid task status.');
  }
  for (const row of data.decisions) assertEnum(row.status, ['open', 'reviewed'], 'decision status');

  const ids = (rows: Record<string, unknown>[]) => new Set(rows.map((row) => row.id));
  const habitIds = ids(data.habits);
  const categoryIds = ids(data.categories);
  const goalIds = ids(data.savings_goals);
  for (const row of data.habit_logs) {
    if (!habitIds.has(row.habit_id)) throw new Error('Backup contains a habit log without its habit.');
  }
  for (const table of ['transactions', 'budgets', 'transaction_templates'] as const) {
    for (const row of data[table]) {
      if (row.category_id !== null && !categoryIds.has(row.category_id)) {
        throw new Error('Backup contains a money record without its category.');
      }
    }
  }
  for (const row of data.savings_contributions) {
    if (!goalIds.has(row.goal_id)) throw new Error('Backup contains a contribution without its savings goal.');
  }

  const dateFields: [typeof ALL_BACKUP_TABLES[number], string][] = [
    ['habit_logs', 'date'], ['transactions', 'date'], ['savings_goals', 'deadline'],
    ['savings_contributions', 'date'], ['prayer_logs', 'date'], ['quran_sessions', 'date'],
    ['tasks', 'due_date'], ['tasks', 'top_three_date'], ['decisions', 'decided_at'],
    ['journal_entries', 'date'],
  ];
  for (const [table, field] of dateFields) {
    for (const row of data[table]) {
      const value = row[field];
      if (value !== null && !isValidDateKey(value as string)) {
        throw new Error(`Backup contains an invalid ${field.replaceAll('_', ' ')}.`);
      }
    }
  }
  for (const row of data.budgets) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(row.month_key as string)) {
      throw new Error('Backup contains an invalid budget month.');
    }
  }

  return { ...obj, tables: data } as BackupPayload;
}

export async function pickAndValidateBackup(): Promise<
  | { cancelled: true }
  | {
      cancelled: false;
      payload: BackupPayload;
      totalRecords: number;
      counts: { habits: number; transactions: number; savingsGoals: number; tasks: number; journalEntries: number };
    }
> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets?.[0]?.uri) {
    return { cancelled: true };
  }

  const file = new File(result.assets[0].uri);
  if (file.size !== null && file.size > 50 * 1024 * 1024) {
    throw new Error('Backup file is too large to safely open (maximum 50 MB).');
  }
  const text = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Could not parse JSON from the selected file.');
  }

  const payload = validateBackupPayload(parsed);
  const totalRecords = ALL_BACKUP_TABLES.reduce(
    (sum, t) => sum + (t === 'settings' ? 0 : payload.tables[t].length),
    0
  );

  return {
    cancelled: false,
    payload,
    totalRecords,
    counts: {
      habits: payload.tables.habits.length,
      transactions: payload.tables.transactions.length,
      savingsGoals: payload.tables.savings_goals.length,
      tasks: payload.tables.tasks.length,
      journalEntries: payload.tables.journal_entries.length,
    },
  };
}

export async function restoreBackupPayload(payload: BackupPayload): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    const existingSettings = await db.getAllAsync<{ key: string; value: string; updated_at: string }>(
      'SELECT key, value, updated_at FROM settings;'
    );
    const localSettings = existingSettings.filter((row) => DEVICE_ONLY_SETTING_KEYS.has(row.key));

    for (const table of DELETE_ORDER) {
      await db.runAsync(`DELETE FROM ${table};`);
    }

    for (const table of INSERT_ORDER) {
      const rows = table === 'settings'
        ? payload.tables.settings.filter((row) => typeof row.key === 'string' && !DEVICE_ONLY_SETTING_KEYS.has(row.key))
        : payload.tables[table];
      const cols = TABLE_COLUMNS[table];
      const placeholders = cols.map(() => '?').join(', ');
      const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders});`;

      for (const row of rows) {
        const values = cols.map((col) => valueForColumn(table, col, row));
        await db.runAsync(sql, values);
      }
    }

    for (const setting of localSettings) {
      await db.runAsync(
        'INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?);',
        [setting.key, setting.value, setting.updated_at]
      );
    }
  });
}

export async function clearAllUserData(): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    for (const table of DELETE_ORDER) {
      await db.runAsync(`DELETE FROM ${table};`);
    }
    await reseedDefaultsOnly(db);
  });
}

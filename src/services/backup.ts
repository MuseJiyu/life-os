import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { getDatabase } from '@/database/client';
import { ALL_BACKUP_TABLES, CURRENT_SCHEMA_VERSION } from '@/database/schema';
import { reseedDefaultsOnly } from '@/database/migrations';
import { isTableOptionalForVersion, valueForColumn } from '@/database/backupCompat';
import { BackupPayload } from '@/types';
import { todayKey } from '@/utils/dates';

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
const DELETE_ORDER: ReadonlyArray<(typeof ALL_BACKUP_TABLES)[number]> = [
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
const INSERT_ORDER: ReadonlyArray<(typeof ALL_BACKUP_TABLES)[number]> = [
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

export async function exportJsonBackup(): Promise<{ fileUri: string; shared: boolean }> {
  const db = await getDatabase();
  const tables = {} as BackupPayload['tables'];

  for (const table of ALL_BACKUP_TABLES) {
    const rows = await db.getAllAsync<Record<string, unknown>>(`SELECT * FROM ${table};`);
    tables[table] = rows;
  }

  const payload: BackupPayload = {
    app: 'LIFE_OS',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
  };

  const fileName = `life-os-backup-${todayKey()}.json`;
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
  if (!raw || typeof raw !== 'object') {
    throw new Error('Selected file is not a valid JSON backup.');
  }
  const obj = raw as Partial<BackupPayload>;
  if (obj.app !== 'LIFE_OS') {
    throw new Error('This file is not a LIFE OS backup.');
  }
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > CURRENT_SCHEMA_VERSION) {
    throw new Error('Backup schema version is incompatible with this app version.');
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
  }
  return { ...obj, tables } as BackupPayload;
}

export async function pickAndValidateBackup(): Promise<
  { cancelled: true } | { cancelled: false; payload: BackupPayload; totalRecords: number }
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

  return { cancelled: false, payload, totalRecords };
}

export async function restoreBackupPayload(payload: BackupPayload): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    for (const table of DELETE_ORDER) {
      await db.runAsync(`DELETE FROM ${table};`);
    }

    for (const table of INSERT_ORDER) {
      const rows = payload.tables[table];
      const cols = TABLE_COLUMNS[table];
      const placeholders = cols.map(() => '?').join(', ');
      const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders});`;

      for (const row of rows) {
        const values = cols.map((col) => valueForColumn(table, col, row));
        await db.runAsync(sql, values);
      }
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

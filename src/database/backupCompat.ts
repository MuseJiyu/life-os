import type { BackupTableName } from './schema';

/**
 * Tables that did not exist before schema v2. Backups exported by an older
 * app version simply don't contain them, which is valid, not corrupt.
 */
export const TABLES_ADDED_IN_V2: readonly BackupTableName[] = [
  'budgets',
  'transaction_templates',
];

/**
 * Columns added after v1 with a NOT NULL DEFAULT. Rows from older backups
 * don't have these keys, so restore fills the same default the migration uses
 * instead of inserting NULL (which would violate NOT NULL and abort the restore).
 */
export const COLUMN_DEFAULTS: Partial<
  Record<BackupTableName, Record<string, string | number>>
> = {
  journal_entries: { title: '', tag: '' },
  habits: { habit_group: 'daily' },
};

export function isTableOptionalForVersion(
  table: BackupTableName,
  schemaVersion: number
): boolean {
  return schemaVersion < 2 && TABLES_ADDED_IN_V2.includes(table);
}

export function valueForColumn(
  table: BackupTableName,
  column: string,
  row: Record<string, unknown>
): string | number | null {
  const v = row[column];
  if (v === undefined || v === null) {
    const fallback = COLUMN_DEFAULTS[table]?.[column];
    return fallback !== undefined ? fallback : null;
  }
  return v as string | number;
}

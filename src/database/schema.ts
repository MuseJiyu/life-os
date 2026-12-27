export const DATABASE_NAME = 'life_os.db';
export const CURRENT_SCHEMA_VERSION = 2;

/**
 * DDL statements for LIFE OS schema version 1.
 *
 * Key invariants:
 * - Foreign keys are enabled on every connection (`PRAGMA foreign_keys = ON`).
 * - Absence of a row in `habit_logs` or `prayer_logs` represents UNRECORDED (never missed).
 * - Financial amounts use integer minor units (`USD` in cents, `SLSH` in whole shillings)
 *   and always carry an explicit `currency` column (`'USD' | 'SLSH'`).
 */
export const SCHEMA_V1_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS habits (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    frequency TEXT NOT NULL CHECK(frequency IN ('daily', 'weekly', 'monthly')),
    target_count INTEGER NOT NULL DEFAULT 1 CHECK(target_count >= 1),
    color TEXT NOT NULL DEFAULT '#00BFFF',
    icon TEXT NOT NULL DEFAULT 'checkmark-circle-outline',
    is_archived INTEGER NOT NULL DEFAULT 0 CHECK(is_archived IN (0, 1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS habit_logs (
    id TEXT PRIMARY KEY NOT NULL,
    habit_id TEXT NOT NULL,
    date TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('completed', 'missed')),
    note TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL,
    UNIQUE(habit_id, date),
    FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
  );`,
  `CREATE INDEX IF NOT EXISTS idx_habit_logs_date ON habit_logs(date);`,
  `CREATE INDEX IF NOT EXISTS idx_habit_logs_habit_date ON habit_logs(habit_id, date);`,

  `CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
    icon TEXT NOT NULL DEFAULT 'pricetag-outline',
    color TEXT NOT NULL DEFAULT '#00BFFF',
    UNIQUE(name, type)
  );`,

  `CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
    currency TEXT NOT NULL CHECK(currency IN ('USD', 'SLSH')),
    amount_minor INTEGER NOT NULL CHECK(amount_minor > 0),
    category_id TEXT,
    title TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    date TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);`,
  `CREATE INDEX IF NOT EXISTS idx_transactions_currency_date ON transactions(currency, date);`,

  `CREATE TABLE IF NOT EXISTS savings_goals (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    currency TEXT NOT NULL CHECK(currency IN ('USD', 'SLSH')),
    target_minor INTEGER NOT NULL CHECK(target_minor > 0),
    current_minor INTEGER NOT NULL DEFAULT 0 CHECK(current_minor >= 0),
    deadline TEXT,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS savings_contributions (
    id TEXT PRIMARY KEY NOT NULL,
    goal_id TEXT NOT NULL,
    amount_minor INTEGER NOT NULL CHECK(amount_minor > 0),
    date TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    FOREIGN KEY (goal_id) REFERENCES savings_goals(id) ON DELETE CASCADE
  );`,
  `CREATE INDEX IF NOT EXISTS idx_savings_contrib_goal ON savings_contributions(goal_id);`,

  `CREATE TABLE IF NOT EXISTS prayer_logs (
    id TEXT PRIMARY KEY NOT NULL,
    date TEXT NOT NULL,
    prayer_name TEXT NOT NULL CHECK(prayer_name IN ('fajr', 'dhuhr', 'asr', 'maghrib', 'isha')),
    status TEXT NOT NULL CHECK(status IN ('prayed', 'missed')),
    updated_at TEXT NOT NULL,
    UNIQUE(date, prayer_name)
  );`,
  `CREATE INDEX IF NOT EXISTS idx_prayer_logs_date ON prayer_logs(date);`,

  `CREATE TABLE IF NOT EXISTS quran_sessions (
    id TEXT PRIMARY KEY NOT NULL,
    date TEXT NOT NULL,
    pages_read INTEGER NOT NULL CHECK(pages_read > 0),
    reference TEXT NOT NULL DEFAULT '',
    duration_minutes INTEGER CHECK(duration_minutes IS NULL OR duration_minutes > 0),
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_quran_sessions_date ON quran_sessions(date);`,

  `CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('low', 'medium', 'high')),
    due_date TEXT,
    is_completed INTEGER NOT NULL DEFAULT 0 CHECK(is_completed IN (0, 1)),
    completed_at TEXT,
    top_three_date TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date);`,
  `CREATE INDEX IF NOT EXISTS idx_tasks_top_three ON tasks(top_three_date);`,

  `CREATE TABLE IF NOT EXISTS decisions (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    situation TEXT NOT NULL,
    options TEXT NOT NULL,
    consequences TEXT NOT NULL,
    chosen_option TEXT NOT NULL,
    reason TEXT NOT NULL,
    expected_outcome TEXT NOT NULL,
    actual_outcome TEXT NOT NULL DEFAULT '',
    lessons_learned TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'reviewed')),
    decided_at TEXT NOT NULL,
    reviewed_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS journal_entries (
    id TEXT PRIMARY KEY NOT NULL,
    date TEXT NOT NULL UNIQUE,
    accomplished TEXT NOT NULL DEFAULT '',
    failed_to_accomplish TEXT NOT NULL DEFAULT '',
    mistakes TEXT NOT NULL DEFAULT '',
    learned TEXT NOT NULL DEFAULT '',
    improve_tomorrow TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
];

export const SCHEMA_V2_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS budgets (
    id TEXT PRIMARY KEY NOT NULL,
    currency TEXT NOT NULL CHECK(currency IN ('USD', 'SLSH')),
    category_id TEXT NOT NULL,
    month_key TEXT NOT NULL,
    limit_minor INTEGER NOT NULL CHECK(limit_minor > 0),
    created_at TEXT NOT NULL,
    UNIQUE(currency, category_id, month_key),
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
  );`,

  `CREATE TABLE IF NOT EXISTS transaction_templates (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
    currency TEXT NOT NULL CHECK(currency IN ('USD', 'SLSH')),
    amount_minor INTEGER NOT NULL CHECK(amount_minor > 0),
    category_id TEXT,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
  );`,
];

export const ALL_BACKUP_TABLES = [
  'settings',
  'habits',
  'habit_logs',
  'categories',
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
] as const;

export type BackupTableName = (typeof ALL_BACKUP_TABLES)[number];

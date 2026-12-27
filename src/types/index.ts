export type ThemeMode = 'dark' | 'light';

export type CurrencyCode = 'USD' | 'SLSH';

export type HabitFrequency = 'daily' | 'weekly' | 'monthly';
export type HabitGroup = 'core' | 'daily';

export type HabitLogStatus = 'completed' | 'missed';

export type TransactionType = 'income' | 'expense';

export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type PrayerLogStatus = 'prayed' | 'missed';

export type TaskPriority = 'low' | 'medium' | 'high';

export type DecisionStatus = 'open' | 'reviewed';

export interface NotificationSettings {
  prayerRemindersEnabled: boolean;
  quranReminderEnabled: boolean;
  quranReminderTime: string; // HH:mm
  reflectionReminderEnabled: boolean;
  reflectionReminderTime: string; // HH:mm
  habitsReminderEnabled: boolean;
  habitsReminderTime: string; // HH:mm
  prayerTimes: Record<PrayerName, string>; // HH:mm
}

export interface AppSettings {
  theme: ThemeMode;
  defaultCurrency: CurrencyCode;
  exchangeRateSlshPerUsd: number; // Manual rate: Sl.Sh per 1 USD
  quranDailyGoalPages: number;
  quranKhatmahPages: number;
  appLockEnabled: boolean;
  notifications: NotificationSettings;
}

export interface Habit {
  id: string;
  title: string;
  description: string;
  frequency: HabitFrequency;
  group: HabitGroup;
  targetCount: number;
  color: string;
  icon: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HabitLog {
  id: string;
  habitId: string;
  date: string; // YYYY-MM-DD
  status: HabitLogStatus;
  note: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  currency: CurrencyCode;
  /** Stored as integer minor units: cents for USD, whole shillings for SLSH. */
  amountMinor: number;
  categoryId: string | null;
  categoryName?: string | null;
  categoryColor?: string | null;
  categoryIcon?: string | null;
  title: string;
  note: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
}

export interface SavingsGoal {
  id: string;
  title: string;
  currency: CurrencyCode;
  targetMinor: number;
  currentMinor: number;
  deadline: string | null; // YYYY-MM-DD
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavingsContribution {
  id: string;
  goalId: string;
  amountMinor: number;
  date: string; // YYYY-MM-DD
  note: string;
  createdAt: string;
}

export interface Budget {
  id: string;
  currency: CurrencyCode;
  categoryId: string;
  categoryName?: string;
  categoryColor?: string;
  monthKey: string; // YYYY-MM
  limitMinor: number;
  createdAt: string;
}

export interface TransactionTemplate {
  id: string;
  title: string;
  type: TransactionType;
  currency: CurrencyCode;
  amountMinor: number;
  categoryId: string | null;
  categoryName?: string | null;
  note: string;
  createdAt: string;
}

export interface CurrencySummary {
  currency: CurrencyCode;
  totalIncomeMinor: number;
  totalExpenseMinor: number;
  balanceMinor: number;
  monthIncomeMinor: number;
  monthExpenseMinor: number;
  monthNetMinor: number;
  monthSavingsRate: number | null; // null when month income is 0
  totalSavingsGoalsMinor: number;
  totalSavedMinor: number;
}

export interface PrayerLog {
  id: string;
  date: string; // YYYY-MM-DD
  prayerName: PrayerName;
  status: PrayerLogStatus;
  updatedAt: string;
}

export interface QuranSession {
  id: string;
  date: string; // YYYY-MM-DD
  pagesRead: number;
  reference: string;
  durationMinutes: number | null;
  notes: string;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: string | null; // YYYY-MM-DD
  isCompleted: boolean;
  completedAt: string | null;
  topThreeDate: string | null; // YYYY-MM-DD when pinned to daily Top 3
  createdAt: string;
  updatedAt: string;
}

export interface Decision {
  id: string;
  title: string;
  situation: string;
  options: string;
  consequences: string;
  chosenOption: string;
  reason: string;
  expectedOutcome: string;
  actualOutcome: string;
  lessonsLearned: string;
  status: DecisionStatus;
  decidedAt: string; // YYYY-MM-DD
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD UNIQUE
  title: string;
  tag: string;
  accomplished: string;
  failedToAccomplish: string;
  mistakes: string;
  learned: string;
  improveTomorrow: string;
  createdAt: string;
  updatedAt: string;
}

export interface BackupPayload {
  app: 'LIFE_OS';
  schemaVersion: number;
  exportedAt: string;
  tables: {
    settings: Array<Record<string, unknown>>;
    habits: Array<Record<string, unknown>>;
    habit_logs: Array<Record<string, unknown>>;
    categories: Array<Record<string, unknown>>;
    transactions: Array<Record<string, unknown>>;
    budgets: Array<Record<string, unknown>>;
    transaction_templates: Array<Record<string, unknown>>;
    savings_goals: Array<Record<string, unknown>>;
    savings_contributions: Array<Record<string, unknown>>;
    prayer_logs: Array<Record<string, unknown>>;
    quran_sessions: Array<Record<string, unknown>>;
    tasks: Array<Record<string, unknown>>;
    decisions: Array<Record<string, unknown>>;
    journal_entries: Array<Record<string, unknown>>;
  };
}

export const PRAYER_ORDER: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const PRAYER_LABELS: Record<PrayerName, string> = {
  fajr: 'Fajr',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

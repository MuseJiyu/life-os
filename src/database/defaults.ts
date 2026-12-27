import { AppSettings, Category, HabitFrequency } from '@/types';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  defaultCurrency: 'USD',
  exchangeRateSlshPerUsd: 8500,
  quranDailyGoalPages: 4,
  quranKhatmahPages: 0,
  appLockEnabled: false,
  notifications: {
    prayerRemindersEnabled: false,
    quranReminderEnabled: false,
    quranReminderTime: '06:30',
    reflectionReminderEnabled: false,
    reflectionReminderTime: '21:30',
    habitsReminderEnabled: false,
    habitsReminderTime: '08:00',
    prayerTimes: {
      fajr: '04:45',
      dhuhr: '12:00',
      asr: '15:15',
      maghrib: '18:00',
      isha: '19:15',
    },
  },
};

/**
 * Default finance categories (pure taxonomy, zero fake transactions or balances).
 */
export const DEFAULT_CATEGORIES: Array<Omit<Category, 'id'> & { id: string }> = [
  { id: 'cat_exp_food', name: 'Food', type: 'expense', icon: 'restaurant-outline', color: '#F59E0B' },
  { id: 'cat_exp_transport', name: 'Transport', type: 'expense', icon: 'bus-outline', color: '#38BDF8' },
  { id: 'cat_exp_education', name: 'University', type: 'expense', icon: 'school-outline', color: '#818CF8' },
  { id: 'cat_exp_internet', name: 'Data & Bills', type: 'expense', icon: 'wifi-outline', color: '#00BFFF' },
  { id: 'cat_exp_health', name: 'Health', type: 'expense', icon: 'medkit-outline', color: '#22C55E' },
  { id: 'cat_exp_personal', name: 'Personal', type: 'expense', icon: 'bag-outline', color: '#EC4899' },
  { id: 'cat_exp_charity', name: 'Charity', type: 'expense', icon: 'heart-outline', color: '#14B8A6' },
  { id: 'cat_exp_other', name: 'Other Expense', type: 'expense', icon: 'ellipsis-horizontal-circle-outline', color: '#64748B' },
  { id: 'cat_inc_allowance', name: 'Allowance', type: 'income', icon: 'wallet-outline', color: '#22C55E' },
  { id: 'cat_inc_salary', name: 'Salary', type: 'income', icon: 'briefcase-outline', color: '#00BFFF' },
  { id: 'cat_inc_freelance', name: 'Freelance', type: 'income', icon: 'laptop-outline', color: '#38BDF8' },
  { id: 'cat_inc_gift', name: 'Gift', type: 'income', icon: 'gift-outline', color: '#F59E0B' },
  { id: 'cat_inc_other', name: 'Other Income', type: 'income', icon: 'cash-outline', color: '#14B8A6' },
];

/**
 * Optional starter habits ONLY inserted if the user explicitly taps
 * "Add starter habits" from the empty Habits screen. Never auto-inserted.
 */
export const STARTER_HABIT_TEMPLATES: Array<{
  title: string;
  description: string;
  frequency: HabitFrequency;
  targetCount: number;
  icon: string;
  color: string;
}> = [
  {
    title: 'Wake up early',
    description: 'Start the morning intentionally before checking messages.',
    frequency: 'daily',
    targetCount: 1,
    icon: 'sunny-outline',
    color: '#F59E0B',
  },
  {
    title: 'Read Quran',
    description: 'Consistent daily reading session, even a few pages.',
    frequency: 'daily',
    targetCount: 1,
    icon: 'book-outline',
    color: '#22C55E',
  },
  {
    title: 'Exercise',
    description: 'Move your body for at least 30 minutes.',
    frequency: 'daily',
    targetCount: 1,
    icon: 'fitness-outline',
    color: '#38BDF8',
  },
  {
    title: 'Learn Python',
    description: 'Focused practice or building a small script.',
    frequency: 'daily',
    targetCount: 1,
    icon: 'code-slash-outline',
    color: '#00BFFF',
  },
  {
    title: 'Study university subjects',
    description: 'Review lectures, notes, or upcoming assignments.',
    frequency: 'daily',
    targetCount: 1,
    icon: 'school-outline',
    color: '#818CF8',
  },
  {
    title: 'Avoid unnecessary social media',
    description: 'Keep scrolling off during focus hours.',
    frequency: 'daily',
    targetCount: 1,
    icon: 'phone-portrait-outline',
    color: '#EC4899',
  },
];

import { listHabits, listHabitLogsInRange } from './habitsRepo';
import { listPrayerLogsInRange, listQuranSessionsInRange } from './islamicRepo';
import { listTasks } from './tasksRepo';
import { getCurrencySummary } from './financeRepo';
import { CurrencySummary } from '@/types';
import { addDays, monthKeyOf, todayKey } from '@/utils/dates';
import { percentage } from '@/utils/validation';

export interface RangeStats {
  period: 'weekly' | 'monthly';
  daysCount: number;
  startDate: string;
  endDate: string;
  habits: {
    activeCount: number;
    expectedSlots: number;
    completed: number;
    missed: number;
    unrecorded: number;
    rateOfRecorded: number | null; // honest rate: completed / (completed + missed)
    dailySeries: Array<{ date: string; completed: number; missed: number }>;
  };
  tasks: {
    total: number;
    completed: number;
    pending: number;
    overdue: number;
    rate: number | null;
  };
  prayers: {
    expectedSlots: number;
    prayed: number;
    missed: number;
    unrecorded: number;
    rateOfRecorded: number | null;
    dailySeries: Array<{ date: string; prayed: number; missed: number }>;
  };
  quran: {
    totalPages: number;
    daysWithReading: number;
    dailyGoal: number;
    daysMeetingGoal: number;
    dailySeries: Array<{ date: string; pages: number }>;
  };
  financeUsd: CurrencySummary;
  financeSlsh: CurrencySummary;
}

/**
 * Computes honest weekly/monthly statistics across all modules.
 * Unrecorded habit/prayer slots are surfaced explicitly and NEVER counted as missed.
 */
export async function computeRangeStats(
  period: 'weekly' | 'monthly',
  quranDailyGoalPages: number
): Promise<RangeStats> {
  const endDate = todayKey();
  const daysCount = period === 'weekly' ? 7 : 30;
  const startDate = addDays(endDate, -(daysCount - 1));
  const dates: string[] = [];
  for (let i = 0; i < daysCount; i++) {
    dates.push(addDays(startDate, i));
  }

  const [habits, habitLogs, prayerLogs, quranSessions, tasks, financeUsd, financeSlsh] =
    await Promise.all([
      listHabits(false),
      listHabitLogsInRange(startDate, endDate),
      listPrayerLogsInRange(startDate, endDate),
      listQuranSessionsInRange(startDate, endDate),
      listTasks(),
      getCurrencySummary('USD', monthKeyOf(endDate)),
      getCurrencySummary('SLSH', monthKeyOf(endDate)),
    ]);

  // Habits
  const habitExpected = habits.length * daysCount;
  const activeIds = new Set(habits.map((h) => h.id));
  const relevantHabitLogs = habitLogs.filter((l) => activeIds.has(l.habitId));
  const hCompleted = relevantHabitLogs.filter((l) => l.status === 'completed').length;
  const hMissed = relevantHabitLogs.filter((l) => l.status === 'missed').length;
  const hRecorded = hCompleted + hMissed;
  const hUnrecorded = Math.max(0, habitExpected - hRecorded);

  const habitByDate = new Map<string, { completed: number; missed: number }>();
  for (const d of dates) habitByDate.set(d, { completed: 0, missed: 0 });
  for (const l of relevantHabitLogs) {
    const bucket = habitByDate.get(l.date);
    if (!bucket) continue;
    if (l.status === 'completed') bucket.completed++;
    else bucket.missed++;
  }

  // Prayers (5 per day)
  const prayerExpected = daysCount * 5;
  const pPrayed = prayerLogs.filter((p) => p.status === 'prayed').length;
  const pMissed = prayerLogs.filter((p) => p.status === 'missed').length;
  const pRecorded = pPrayed + pMissed;
  const pUnrecorded = Math.max(0, prayerExpected - pRecorded);

  const prayerByDate = new Map<string, { prayed: number; missed: number }>();
  for (const d of dates) prayerByDate.set(d, { prayed: 0, missed: 0 });
  for (const p of prayerLogs) {
    const bucket = prayerByDate.get(p.date);
    if (!bucket) continue;
    if (p.status === 'prayed') bucket.prayed++;
    else bucket.missed++;
  }

  // Quran
  const pagesByDate = new Map<string, number>();
  for (const d of dates) pagesByDate.set(d, 0);
  let totalPages = 0;
  for (const s of quranSessions) {
    totalPages += s.pagesRead;
    pagesByDate.set(s.date, (pagesByDate.get(s.date) ?? 0) + s.pagesRead);
  }
  const daysWithReading = Array.from(pagesByDate.values()).filter((p) => p > 0).length;
  const daysMeetingGoal = Array.from(pagesByDate.values()).filter(
    (p) => p >= quranDailyGoalPages
  ).length;

  // Tasks (tasks created, due, or completed inside window — or currently overdue)
  const windowTasks = tasks.filter((t) => {
    const createdDay = t.createdAt.slice(0, 10);
    const inCreated = createdDay >= startDate && createdDay <= endDate;
    const inDue = t.dueDate !== null && t.dueDate >= startDate && t.dueDate <= endDate;
    const inCompleted =
      t.completedAt !== null &&
      t.completedAt.slice(0, 10) >= startDate &&
      t.completedAt.slice(0, 10) <= endDate;
    return inCreated || inDue || inCompleted;
  });
  const tCompleted = windowTasks.filter((t) => t.isCompleted).length;
  const tPending = windowTasks.filter((t) => !t.isCompleted).length;
  const tOverdue = tasks.filter((t) => !t.isCompleted && t.dueDate !== null && t.dueDate < endDate).length;

  return {
    period,
    daysCount,
    startDate,
    endDate,
    habits: {
      activeCount: habits.length,
      expectedSlots: habitExpected,
      completed: hCompleted,
      missed: hMissed,
      unrecorded: hUnrecorded,
      rateOfRecorded: percentage(hCompleted, hRecorded),
      dailySeries: dates.map((date) => ({
        date,
        ...(habitByDate.get(date) ?? { completed: 0, missed: 0 }),
      })),
    },
    tasks: {
      total: windowTasks.length,
      completed: tCompleted,
      pending: tPending,
      overdue: tOverdue,
      rate: percentage(tCompleted, windowTasks.length),
    },
    prayers: {
      expectedSlots: prayerExpected,
      prayed: pPrayed,
      missed: pMissed,
      unrecorded: pUnrecorded,
      rateOfRecorded: percentage(pPrayed, pRecorded),
      dailySeries: dates.map((date) => ({
        date,
        ...(prayerByDate.get(date) ?? { prayed: 0, missed: 0 }),
      })),
    },
    quran: {
      totalPages,
      daysWithReading,
      dailyGoal: quranDailyGoalPages,
      daysMeetingGoal,
      dailySeries: dates.map((date) => ({
        date,
        pages: pagesByDate.get(date) ?? 0,
      })),
    },
    financeUsd,
    financeSlsh,
  };
}

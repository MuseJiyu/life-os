import { create } from 'zustand';
import { PrayerLog, PrayerLogStatus, PrayerName, QuranSession } from '@/types';
import {
  createQuranSession,
  deleteQuranSession,
  listPrayerLogsInRange,
  listQuranSessionsInRange,
  listRecentQuranSessions,
  setPrayerLog,
  updateQuranSession,
} from '@/database/repositories/islamicRepo';
import { addDays, todayKey } from '@/utils/dates';

interface IslamicState {
  prayerLogs: PrayerLog[];
  quranSessions: QuranSession[];
  weeklyQuranSessions: QuranSession[];
  loaded: boolean;
  refresh: () => Promise<void>;
  setPrayer: (date: string, prayerName: PrayerName, status: PrayerLogStatus | null) => Promise<void>;
  addQuranSession: (input: {
    date: string;
    pagesRead: number;
    reference?: string;
    durationMinutes?: number | null;
    notes?: string;
  }) => Promise<void>;
  editQuranSession: (
    id: string,
    input: {
      date: string;
      pagesRead: number;
      reference?: string;
      durationMinutes?: number | null;
      notes?: string;
    }
  ) => Promise<void>;
  removeQuranSession: (id: string) => Promise<void>;
}

export const useIslamicStore = create<IslamicState>((set, get) => ({
  prayerLogs: [],
  quranSessions: [],
  weeklyQuranSessions: [],
  loaded: false,

  refresh: async () => {
    const today = todayKey();
    const weekStart = addDays(today, -6);
    const monthStart = addDays(today, -29);
    const [prayerLogs, weeklyQuranSessions, quranSessions] = await Promise.all([
      listPrayerLogsInRange(monthStart, today),
      listQuranSessionsInRange(weekStart, today),
      listRecentQuranSessions(40),
    ]);
    set({ prayerLogs, weeklyQuranSessions, quranSessions, loaded: true });
  },

  setPrayer: async (date, prayerName, status) => {
    await setPrayerLog(date, prayerName, status);
    await get().refresh();
  },

  addQuranSession: async (input) => {
    await createQuranSession(input);
    await get().refresh();
  },

  editQuranSession: async (id, input) => {
    await updateQuranSession(id, input);
    await get().refresh();
  },

  removeQuranSession: async (id) => {
    await deleteQuranSession(id);
    await get().refresh();
  },
}));

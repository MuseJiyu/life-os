import { create } from 'zustand';
import { Habit, HabitLog, HabitLogStatus } from '@/types';
import {
  CreateHabitInput,
  createHabit,
  deleteHabit,
  listHabitLogsInRange,
  listHabits,
  setHabitLog,
  updateHabit,
} from '@/database/repositories/habitsRepo';
import { STARTER_HABIT_TEMPLATES } from '@/database/defaults';
import { addDays, todayKey } from '@/utils/dates';

interface HabitsState {
  habits: Habit[];
  logs: HabitLog[];
  loaded: boolean;
  loading: boolean;
  refresh: (startDate?: string, endDate?: string) => Promise<void>;
  addHabit: (input: CreateHabitInput) => Promise<void>;
  editHabit: (id: string, input: Partial<CreateHabitInput> & { isArchived?: boolean }) => Promise<void>;
  removeHabit: (id: string) => Promise<void>;
  logHabit: (habitId: string, date: string, status: HabitLogStatus | null, note?: string) => Promise<void>;
  addStarterHabits: () => Promise<void>;
}

export const useHabitsStore = create<HabitsState>((set, get) => ({
  habits: [],
  logs: [],
  loaded: false,
  loading: false,

  refresh: async (startDate, endDate) => {
    set({ loading: true });
    try {
      const end = endDate ?? todayKey();
      const start = startDate ?? addDays(end, -120);
      const [habits, logs] = await Promise.all([
        listHabits(false),
        listHabitLogsInRange(start, end),
      ]);
      set({ habits, logs, loaded: true });
    } finally {
      set({ loading: false });
    }
  },

  addHabit: async (input) => {
    await createHabit(input);
    await get().refresh();
  },

  editHabit: async (id, input) => {
    await updateHabit(id, input);
    await get().refresh();
  },

  removeHabit: async (id) => {
    await deleteHabit(id);
    await get().refresh();
  },

  logHabit: async (habitId, date, status, note) => {
    await setHabitLog(habitId, date, status, note);
    await get().refresh();
  },

  addStarterHabits: async () => {
    for (const tpl of STARTER_HABIT_TEMPLATES) {
      await createHabit(tpl);
    }
    await get().refresh();
  },
}));

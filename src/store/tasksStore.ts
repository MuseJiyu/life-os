import { create } from 'zustand';
import { Task } from '@/types';
import {
  countTopThreeForDate,
  createTask,
  deleteTask,
  listTasks,
  setTaskTopThree,
  toggleTaskCompleted,
  updateTask,
  UpsertTaskInput,
} from '@/database/repositories/tasksRepo';
import { todayKey } from '@/utils/dates';

interface TasksState {
  tasks: Task[];
  loaded: boolean;
  refresh: () => Promise<void>;
  addTask: (input: UpsertTaskInput) => Promise<Task>;
  editTask: (id: string, input: UpsertTaskInput) => Promise<void>;
  toggleTask: (id: string, isCompleted: boolean) => Promise<void>;
  toggleTopThree: (id: string, dateKey?: string) => Promise<{ ok: boolean; reason?: string }>;
  removeTask: (id: string) => Promise<void>;
}

export const useTasksStore = create<TasksState>((set, get) => ({
  tasks: [],
  loaded: false,

  refresh: async () => {
    const tasks = await listTasks();
    set({ tasks, loaded: true });
  },

  addTask: async (input) => {
    const created = await createTask(input);
    await get().refresh();
    return created;
  },

  editTask: async (id, input) => {
    await updateTask(id, input);
    await get().refresh();
  },

  toggleTask: async (id, isCompleted) => {
    await toggleTaskCompleted(id, isCompleted);
    await get().refresh();
  },

  toggleTopThree: async (id, dateKey = todayKey()) => {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return { ok: false, reason: 'Task not found.' };

    if (task.topThreeDate === dateKey) {
      await setTaskTopThree(id, null);
      await get().refresh();
      return { ok: true };
    }

    const currentCount = await countTopThreeForDate(dateKey);
    if (currentCount >= 3) {
      return {
        ok: false,
        reason: 'You already have 3 top priorities for today. Unpin one first to swap it.',
      };
    }

    await setTaskTopThree(id, dateKey);
    await get().refresh();
    return { ok: true };
  },

  removeTask: async (id) => {
    await deleteTask(id);
    await get().refresh();
  },
}));

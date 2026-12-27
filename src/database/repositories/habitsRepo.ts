import { getDatabase } from '../client';
import { Habit, HabitFrequency, HabitGroup, HabitLog, HabitLogStatus } from '@/types';
import { addDays, nowIso, todayKey } from '@/utils/dates';
import { generateId } from '@/utils/validation';

interface HabitRow {
  id: string;
  title: string;
  description: string;
  frequency: HabitFrequency;
  habit_group: HabitGroup;
  target_count: number;
  color: string;
  icon: string;
  is_archived: number;
  created_at: string;
  updated_at: string;
}

interface HabitLogRow {
  id: string;
  habit_id: string;
  date: string;
  status: HabitLogStatus;
  note: string;
  updated_at: string;
}

function mapHabit(row: HabitRow): Habit {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    frequency: row.frequency,
    group: row.habit_group === 'core' ? 'core' : 'daily',
    targetCount: row.target_count,
    color: row.color,
    icon: row.icon,
    isArchived: row.is_archived === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapLog(row: HabitLogRow): HabitLog {
  return {
    id: row.id,
    habitId: row.habit_id,
    date: row.date,
    status: row.status,
    note: row.note,
    updatedAt: row.updated_at,
  };
}

export async function listHabits(includeArchived = false): Promise<Habit[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<HabitRow>(
    includeArchived
      ? 'SELECT * FROM habits ORDER BY is_archived ASC, created_at ASC;'
      : 'SELECT * FROM habits WHERE is_archived = 0 ORDER BY created_at ASC;'
  );
  return rows.map(mapHabit);
}

export interface CreateHabitInput {
  title: string;
  description?: string;
  frequency: HabitFrequency;
  group?: HabitGroup;
  targetCount?: number;
  color?: string;
  icon?: string;
}

export async function createHabit(input: CreateHabitInput): Promise<Habit> {
  const db = await getDatabase();
  const id = generateId('hab');
  const ts = nowIso();
  const targetCount = Math.max(1, Math.round(input.targetCount ?? 1));

  await db.runAsync(
    `INSERT INTO habits (id, title, description, frequency, habit_group, target_count, color, icon, is_archived, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?);`,
    [
      id,
      input.title.trim(),
      (input.description ?? '').trim(),
      input.frequency,
      input.group ?? 'daily',
      targetCount,
      input.color ?? '#00BFFF',
      input.icon ?? 'checkmark-circle-outline',
      ts,
      ts,
    ]
  );

  return {
    id,
    title: input.title.trim(),
    description: (input.description ?? '').trim(),
    frequency: input.frequency,
    group: input.group ?? 'daily',
    targetCount,
    color: input.color ?? '#00BFFF',
    icon: input.icon ?? 'checkmark-circle-outline',
    isArchived: false,
    createdAt: ts,
    updatedAt: ts,
  };
}

export async function updateHabit(
  id: string,
  input: Partial<CreateHabitInput> & { isArchived?: boolean }
): Promise<void> {
  const db = await getDatabase();
  const existing = await db.getFirstAsync<HabitRow>('SELECT * FROM habits WHERE id = ?;', [id]);
  if (!existing) return;

  await db.runAsync(
    `UPDATE habits
     SET title = ?, description = ?, frequency = ?, habit_group = ?, target_count = ?, color = ?, icon = ?, is_archived = ?, updated_at = ?
     WHERE id = ?;`,
    [
      (input.title ?? existing.title).trim(),
      (input.description ?? existing.description).trim(),
      input.frequency ?? existing.frequency,
      input.group ?? existing.habit_group ?? 'daily',
      Math.max(1, Math.round(input.targetCount ?? existing.target_count)),
      input.color ?? existing.color,
      input.icon ?? existing.icon,
      input.isArchived === undefined ? existing.is_archived : input.isArchived ? 1 : 0,
      nowIso(),
      id,
    ]
  );
}

export async function deleteHabit(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM habits WHERE id = ?;', [id]);
}

export async function listHabitLogsInRange(startDate: string, endDate: string): Promise<HabitLog[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<HabitLogRow>(
    'SELECT * FROM habit_logs WHERE date >= ? AND date <= ? ORDER BY date ASC;',
    [startDate, endDate]
  );
  return rows.map(mapLog);
}

export async function listLogsForHabit(habitId: string): Promise<HabitLog[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<HabitLogRow>(
    'SELECT * FROM habit_logs WHERE habit_id = ? ORDER BY date ASC;',
    [habitId]
  );
  return rows.map(mapLog);
}

/**
 * Explicitly sets a habit log to 'completed' or 'missed'.
 * Pass null to clear the row back to UNRECORDED (never assumed missed).
 */
export async function setHabitLog(
  habitId: string,
  date: string,
  status: HabitLogStatus | null,
  note = ''
): Promise<void> {
  const db = await getDatabase();
  if (status === null) {
    await db.runAsync('DELETE FROM habit_logs WHERE habit_id = ? AND date = ?;', [habitId, date]);
    return;
  }

  await db.runAsync(
    `INSERT INTO habit_logs (id, habit_id, date, status, note, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(habit_id, date) DO UPDATE SET
       status = excluded.status,
       note = excluded.note,
       updated_at = excluded.updated_at;`,
    [generateId('hlog'), habitId, date, status, note.trim(), nowIso()]
  );
}

/**
 * Computes current consecutive-day completion streak and best streak
 * from explicitly logged completed days.
 */
export function computeHabitStreaks(logs: HabitLog[], asOfDate: string = todayKey()): {
  currentStreak: number;
  bestStreak: number;
} {
  const completedDates = new Set(
    logs.filter((l) => l.status === 'completed').map((l) => l.date)
  );

  if (completedDates.size === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  // Current streak: start from today if completed, otherwise allow checking yesterday
  // so a streak isn't broken simply because today hasn't been logged yet.
  let currentStreak = 0;
  let cursor = completedDates.has(asOfDate) ? asOfDate : addDays(asOfDate, -1);
  while (completedDates.has(cursor)) {
    currentStreak++;
    cursor = addDays(cursor, -1);
  }

  const sorted = Array.from(completedDates).sort();
  let bestStreak = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sorted) {
    if (prev && addDays(prev, 1) === d) {
      run++;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prev = d;
  }

  return { currentStreak, bestStreak };
}

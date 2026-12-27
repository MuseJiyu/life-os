import { getDatabase } from '../client';
import { Task, TaskPriority } from '@/types';
import { nowIso } from '@/utils/dates';
import { generateId } from '@/utils/validation';

interface TaskRow {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  due_date: string | null;
  is_completed: number;
  completed_at: string | null;
  top_three_date: string | null;
  created_at: string;
  updated_at: string;
}

function mapTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    dueDate: row.due_date,
    isCompleted: row.is_completed === 1,
    completedAt: row.completed_at,
    topThreeDate: row.top_three_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listTasks(): Promise<Task[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<TaskRow>(
    `SELECT * FROM tasks
     ORDER BY is_completed ASC,
              CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END ASC,
              CASE WHEN due_date IS NULL THEN 1 ELSE 0 END ASC,
              due_date ASC,
              created_at DESC;`
  );
  return rows.map(mapTask);
}

export interface UpsertTaskInput {
  title: string;
  description?: string;
  priority: TaskPriority;
  dueDate?: string | null;
  topThreeDate?: string | null;
}

export async function createTask(input: UpsertTaskInput): Promise<Task> {
  const db = await getDatabase();
  const id = generateId('task');
  const ts = nowIso();
  const row: Task = {
    id,
    title: input.title.trim(),
    description: (input.description ?? '').trim(),
    priority: input.priority,
    dueDate: input.dueDate || null,
    isCompleted: false,
    completedAt: null,
    topThreeDate: input.topThreeDate || null,
    createdAt: ts,
    updatedAt: ts,
  };

  await db.runAsync(
    `INSERT INTO tasks (id, title, description, priority, due_date, is_completed, completed_at, top_three_date, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 0, NULL, ?, ?, ?);`,
    [row.id, row.title, row.description, row.priority, row.dueDate, row.topThreeDate, ts, ts]
  );

  return row;
}

export async function updateTask(id: string, input: UpsertTaskInput): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE tasks
     SET title = ?, description = ?, priority = ?, due_date = ?, top_three_date = ?, updated_at = ?
     WHERE id = ?;`,
    [
      input.title.trim(),
      (input.description ?? '').trim(),
      input.priority,
      input.dueDate || null,
      input.topThreeDate === undefined ? null : input.topThreeDate,
      nowIso(),
      id,
    ]
  );
}

export async function toggleTaskCompleted(id: string, isCompleted: boolean): Promise<void> {
  const db = await getDatabase();
  const ts = nowIso();
  await db.runAsync(
    `UPDATE tasks SET is_completed = ?, completed_at = ?, updated_at = ? WHERE id = ?;`,
    [isCompleted ? 1 : 0, isCompleted ? ts : null, ts, id]
  );
}

export async function setTaskTopThree(id: string, dateKey: string | null): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE tasks SET top_three_date = ?, updated_at = ? WHERE id = ?;', [
    dateKey,
    nowIso(),
    id,
  ]);
}

export async function countTopThreeForDate(dateKey: string): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ cnt: number }>(
    'SELECT COUNT(*) AS cnt FROM tasks WHERE top_three_date = ?;',
    [dateKey]
  );
  return row?.cnt ?? 0;
}

export async function deleteTask(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM tasks WHERE id = ?;', [id]);
}

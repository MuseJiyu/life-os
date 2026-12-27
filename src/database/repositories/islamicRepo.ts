import { getDatabase } from '../client';
import { PrayerLog, PrayerLogStatus, PrayerName, QuranSession } from '@/types';
import { nowIso } from '@/utils/dates';
import { generateId } from '@/utils/validation';

interface PrayerLogRow {
  id: string;
  date: string;
  prayer_name: PrayerName;
  status: PrayerLogStatus;
  updated_at: string;
}

interface QuranSessionRow {
  id: string;
  date: string;
  pages_read: number;
  reference: string;
  duration_minutes: number | null;
  notes: string;
  created_at: string;
}

function mapPrayer(row: PrayerLogRow): PrayerLog {
  return {
    id: row.id,
    date: row.date,
    prayerName: row.prayer_name,
    status: row.status,
    updatedAt: row.updated_at,
  };
}

function mapQuran(row: QuranSessionRow): QuranSession {
  return {
    id: row.id,
    date: row.date,
    pagesRead: row.pages_read,
    reference: row.reference,
    durationMinutes: row.duration_minutes,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

export async function listPrayerLogsForDate(date: string): Promise<PrayerLog[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<PrayerLogRow>(
    'SELECT * FROM prayer_logs WHERE date = ?;',
    [date]
  );
  return rows.map(mapPrayer);
}

export async function listPrayerLogsInRange(startDate: string, endDate: string): Promise<PrayerLog[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<PrayerLogRow>(
    'SELECT * FROM prayer_logs WHERE date >= ? AND date <= ? ORDER BY date ASC;',
    [startDate, endDate]
  );
  return rows.map(mapPrayer);
}

/**
 * Pass null to clear back to UNRECORDED (never assumed missed).
 */
export async function setPrayerLog(
  date: string,
  prayerName: PrayerName,
  status: PrayerLogStatus | null
): Promise<void> {
  const db = await getDatabase();
  if (status === null) {
    await db.runAsync('DELETE FROM prayer_logs WHERE date = ? AND prayer_name = ?;', [
      date,
      prayerName,
    ]);
    return;
  }

  await db.runAsync(
    `INSERT INTO prayer_logs (id, date, prayer_name, status, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(date, prayer_name) DO UPDATE SET
       status = excluded.status,
       updated_at = excluded.updated_at;`,
    [generateId('pray'), date, prayerName, status, nowIso()]
  );
}

export async function listQuranSessionsInRange(
  startDate: string,
  endDate: string
): Promise<QuranSession[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<QuranSessionRow>(
    'SELECT * FROM quran_sessions WHERE date >= ? AND date <= ? ORDER BY date DESC, created_at DESC;',
    [startDate, endDate]
  );
  return rows.map(mapQuran);
}

export async function listRecentQuranSessions(limit = 30): Promise<QuranSession[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<QuranSessionRow>(
    'SELECT * FROM quran_sessions ORDER BY date DESC, created_at DESC LIMIT ?;',
    [Math.max(1, limit)]
  );
  return rows.map(mapQuran);
}

export async function createQuranSession(input: {
  date: string;
  pagesRead: number;
  reference?: string;
  durationMinutes?: number | null;
  notes?: string;
}): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO quran_sessions (id, date, pages_read, reference, duration_minutes, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?);`,
    [
      generateId('qur'),
      input.date,
      Math.max(1, Math.round(input.pagesRead)),
      (input.reference ?? '').trim(),
      input.durationMinutes ? Math.max(1, Math.round(input.durationMinutes)) : null,
      (input.notes ?? '').trim(),
      nowIso(),
    ]
  );
}

export async function updateQuranSession(
  id: string,
  input: {
    date: string;
    pagesRead: number;
    reference?: string;
    durationMinutes?: number | null;
    notes?: string;
  }
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE quran_sessions
     SET date = ?, pages_read = ?, reference = ?, duration_minutes = ?, notes = ?
     WHERE id = ?;`,
    [
      input.date,
      Math.max(1, Math.round(input.pagesRead)),
      (input.reference ?? '').trim(),
      input.durationMinutes ? Math.max(1, Math.round(input.durationMinutes)) : null,
      (input.notes ?? '').trim(),
      id,
    ]
  );
}

export async function deleteQuranSession(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM quran_sessions WHERE id = ?;', [id]);
}

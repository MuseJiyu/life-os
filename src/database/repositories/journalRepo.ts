import { getDatabase } from '../client';
import { JournalEntry } from '@/types';
import { nowIso } from '@/utils/dates';
import { generateId } from '@/utils/validation';

interface JournalRow {
  id: string;
  date: string;
  accomplished: string;
  failed_to_accomplish: string;
  mistakes: string;
  learned: string;
  improve_tomorrow: string;
  created_at: string;
  updated_at: string;
}

function mapJournal(row: JournalRow): JournalEntry {
  return {
    id: row.id,
    date: row.date,
    accomplished: row.accomplished,
    failedToAccomplish: row.failed_to_accomplish,
    mistakes: row.mistakes,
    learned: row.learned,
    improveTomorrow: row.improve_tomorrow,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listJournalEntries(searchQuery?: string): Promise<JournalEntry[]> {
  const db = await getDatabase();
  const q = searchQuery?.trim();
  if (q) {
    const like = `%${q}%`;
    const rows = await db.getAllAsync<JournalRow>(
      `SELECT * FROM journal_entries
       WHERE date LIKE ?
          OR accomplished LIKE ?
          OR failed_to_accomplish LIKE ?
          OR mistakes LIKE ?
          OR learned LIKE ?
          OR improve_tomorrow LIKE ?
       ORDER BY date DESC;`,
      [like, like, like, like, like, like]
    );
    return rows.map(mapJournal);
  }

  const rows = await db.getAllAsync<JournalRow>(
    'SELECT * FROM journal_entries ORDER BY date DESC;'
  );
  return rows.map(mapJournal);
}

export async function getJournalByDate(date: string): Promise<JournalEntry | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<JournalRow>(
    'SELECT * FROM journal_entries WHERE date = ?;',
    [date]
  );
  return row ? mapJournal(row) : null;
}

export async function upsertJournalEntry(input: {
  date: string;
  accomplished: string;
  failedToAccomplish: string;
  mistakes: string;
  learned: string;
  improveTomorrow: string;
}): Promise<JournalEntry> {
  const db = await getDatabase();
  const ts = nowIso();
  const existing = await getJournalByDate(input.date);

  if (existing) {
    await db.runAsync(
      `UPDATE journal_entries
       SET accomplished = ?, failed_to_accomplish = ?, mistakes = ?, learned = ?, improve_tomorrow = ?, updated_at = ?
       WHERE date = ?;`,
      [
        input.accomplished.trim(),
        input.failedToAccomplish.trim(),
        input.mistakes.trim(),
        input.learned.trim(),
        input.improveTomorrow.trim(),
        ts,
        input.date,
      ]
    );
    return {
      ...existing,
      accomplished: input.accomplished.trim(),
      failedToAccomplish: input.failedToAccomplish.trim(),
      mistakes: input.mistakes.trim(),
      learned: input.learned.trim(),
      improveTomorrow: input.improveTomorrow.trim(),
      updatedAt: ts,
    };
  }

  const id = generateId('jrn');
  await db.runAsync(
    `INSERT INTO journal_entries (id, date, accomplished, failed_to_accomplish, mistakes, learned, improve_tomorrow, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      id,
      input.date,
      input.accomplished.trim(),
      input.failedToAccomplish.trim(),
      input.mistakes.trim(),
      input.learned.trim(),
      input.improveTomorrow.trim(),
      ts,
      ts,
    ]
  );

  return {
    id,
    date: input.date,
    accomplished: input.accomplished.trim(),
    failedToAccomplish: input.failedToAccomplish.trim(),
    mistakes: input.mistakes.trim(),
    learned: input.learned.trim(),
    improveTomorrow: input.improveTomorrow.trim(),
    createdAt: ts,
    updatedAt: ts,
  };
}

export async function deleteJournalEntryByDate(date: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM journal_entries WHERE date = ?;', [date]);
}

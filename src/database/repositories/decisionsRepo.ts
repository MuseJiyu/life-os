import { getDatabase } from '../client';
import { Decision, DecisionStatus } from '@/types';
import { nowIso, todayKey } from '@/utils/dates';
import { generateId } from '@/utils/validation';

interface DecisionRow {
  id: string;
  title: string;
  situation: string;
  options: string;
  consequences: string;
  chosen_option: string;
  reason: string;
  expected_outcome: string;
  actual_outcome: string;
  lessons_learned: string;
  status: DecisionStatus;
  decided_at: string;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

function mapDecision(row: DecisionRow): Decision {
  return {
    id: row.id,
    title: row.title,
    situation: row.situation,
    options: row.options,
    consequences: row.consequences,
    chosenOption: row.chosen_option,
    reason: row.reason,
    expectedOutcome: row.expected_outcome,
    actualOutcome: row.actual_outcome,
    lessonsLearned: row.lessons_learned,
    status: row.status,
    decidedAt: row.decided_at,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listDecisions(): Promise<Decision[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<DecisionRow>(
    'SELECT * FROM decisions ORDER BY decided_at DESC, created_at DESC;'
  );
  return rows.map(mapDecision);
}

export async function getDecisionById(id: string): Promise<Decision | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<DecisionRow>('SELECT * FROM decisions WHERE id = ?;', [id]);
  return row ? mapDecision(row) : null;
}

export interface UpsertDecisionInput {
  title: string;
  situation: string;
  options: string;
  consequences: string;
  chosenOption: string;
  reason: string;
  expectedOutcome: string;
  actualOutcome?: string;
  lessonsLearned?: string;
  decidedAt?: string;
}

export async function createDecision(input: UpsertDecisionInput): Promise<Decision> {
  const db = await getDatabase();
  const id = generateId('dec');
  const ts = nowIso();
  const decidedAt = input.decidedAt || todayKey();
  const actualOutcome = (input.actualOutcome ?? '').trim();
  const lessonsLearned = (input.lessonsLearned ?? '').trim();
  const isReviewed = Boolean(actualOutcome || lessonsLearned);

  await db.runAsync(
    `INSERT INTO decisions (
      id, title, situation, options, consequences, chosen_option, reason,
      expected_outcome, actual_outcome, lessons_learned, status, decided_at,
      reviewed_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      id,
      input.title.trim(),
      input.situation.trim(),
      input.options.trim(),
      input.consequences.trim(),
      input.chosenOption.trim(),
      input.reason.trim(),
      input.expectedOutcome.trim(),
      actualOutcome,
      lessonsLearned,
      isReviewed ? 'reviewed' : 'open',
      decidedAt,
      isReviewed ? ts : null,
      ts,
      ts,
    ]
  );

  return {
    id,
    title: input.title.trim(),
    situation: input.situation.trim(),
    options: input.options.trim(),
    consequences: input.consequences.trim(),
    chosenOption: input.chosenOption.trim(),
    reason: input.reason.trim(),
    expectedOutcome: input.expectedOutcome.trim(),
    actualOutcome,
    lessonsLearned,
    status: isReviewed ? 'reviewed' : 'open',
    decidedAt,
    reviewedAt: isReviewed ? ts : null,
    createdAt: ts,
    updatedAt: ts,
  };
}

export async function updateDecision(id: string, input: UpsertDecisionInput): Promise<void> {
  const db = await getDatabase();
  const actualOutcome = (input.actualOutcome ?? '').trim();
  const lessonsLearned = (input.lessonsLearned ?? '').trim();
  const isReviewed = Boolean(actualOutcome || lessonsLearned);
  const ts = nowIso();

  await db.runAsync(
    `UPDATE decisions
     SET title = ?, situation = ?, options = ?, consequences = ?, chosen_option = ?,
         reason = ?, expected_outcome = ?, actual_outcome = ?, lessons_learned = ?,
         status = ?, decided_at = ?, reviewed_at = CASE WHEN ? = 'reviewed' THEN COALESCE(reviewed_at, ?) ELSE NULL END,
         updated_at = ?
     WHERE id = ?;`,
    [
      input.title.trim(),
      input.situation.trim(),
      input.options.trim(),
      input.consequences.trim(),
      input.chosenOption.trim(),
      input.reason.trim(),
      input.expectedOutcome.trim(),
      actualOutcome,
      lessonsLearned,
      isReviewed ? 'reviewed' : 'open',
      input.decidedAt || todayKey(),
      isReviewed ? 'reviewed' : 'open',
      ts,
      ts,
      id,
    ]
  );
}

export async function deleteDecision(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM decisions WHERE id = ?;', [id]);
}

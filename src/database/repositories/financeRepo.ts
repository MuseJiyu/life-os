import { getDatabase } from '../client';
import {
  Category,
  CurrencyCode,
  CurrencySummary,
  SavingsContribution,
  SavingsGoal,
  Transaction,
  TransactionType,
} from '@/types';
import { currentMonthKey, nowIso } from '@/utils/dates';
import { generateId } from '@/utils/validation';

interface CategoryRow {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
}

interface TransactionRow {
  id: string;
  type: TransactionType;
  currency: CurrencyCode;
  amount_minor: number;
  category_id: string | null;
  category_name: string | null;
  category_color: string | null;
  category_icon: string | null;
  title: string;
  note: string;
  date: string;
  created_at: string;
  updated_at: string;
}

interface SavingsGoalRow {
  id: string;
  title: string;
  currency: CurrencyCode;
  target_minor: number;
  current_minor: number;
  deadline: string | null;
  note: string;
  created_at: string;
  updated_at: string;
}

interface SavingsContribRow {
  id: string;
  goal_id: string;
  amount_minor: number;
  date: string;
  note: string;
  created_at: string;
}

function mapTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    type: row.type,
    currency: row.currency,
    amountMinor: row.amount_minor,
    categoryId: row.category_id,
    categoryName: row.category_name,
    categoryColor: row.category_color,
    categoryIcon: row.category_icon,
    title: row.title,
    note: row.note,
    date: row.date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapGoal(row: SavingsGoalRow): SavingsGoal {
  return {
    id: row.id,
    title: row.title,
    currency: row.currency,
    targetMinor: row.target_minor,
    currentMinor: row.current_minor,
    deadline: row.deadline,
    note: row.note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listCategories(type?: TransactionType): Promise<Category[]> {
  const db = await getDatabase();
  const rows = type
    ? await db.getAllAsync<CategoryRow>(
        'SELECT * FROM categories WHERE type = ? ORDER BY name ASC;',
        [type]
      )
    : await db.getAllAsync<CategoryRow>('SELECT * FROM categories ORDER BY type ASC, name ASC;');
  return rows;
}

export async function createCategory(input: {
  name: string;
  type: TransactionType;
  icon?: string;
  color?: string;
}): Promise<Category> {
  const db = await getDatabase();
  const id = generateId('cat');
  const cat: Category = {
    id,
    name: input.name.trim(),
    type: input.type,
    icon: input.icon ?? 'pricetag-outline',
    color: input.color ?? '#00BFFF',
  };
  await db.runAsync(
    'INSERT INTO categories (id, name, type, icon, color) VALUES (?, ?, ?, ?, ?);',
    [cat.id, cat.name, cat.type, cat.icon, cat.color]
  );
  return cat;
}

export async function deleteCategory(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM categories WHERE id = ?;', [id]);
}

export async function listTransactions(filters?: {
  currency?: CurrencyCode;
  monthKey?: string;
  type?: TransactionType;
  limit?: number;
}): Promise<Transaction[]> {
  const db = await getDatabase();
  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (filters?.currency) {
    clauses.push('t.currency = ?');
    params.push(filters.currency);
  }
  if (filters?.monthKey) {
    clauses.push('substr(t.date, 1, 7) = ?');
    params.push(filters.monthKey);
  }
  if (filters?.type) {
    clauses.push('t.type = ?');
    params.push(filters.type);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const limitSql = filters?.limit ? `LIMIT ${Math.max(1, Math.round(filters.limit))}` : '';

  const rows = await db.getAllAsync<TransactionRow>(
    `SELECT t.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon
     FROM transactions t
     LEFT JOIN categories c ON c.id = t.category_id
     ${where}
     ORDER BY t.date DESC, t.created_at DESC
     ${limitSql};`,
    params
  );

  return rows.map(mapTransaction);
}

export interface UpsertTransactionInput {
  type: TransactionType;
  currency: CurrencyCode;
  amountMinor: number;
  categoryId: string | null;
  title: string;
  note?: string;
  date: string;
}

export async function createTransaction(input: UpsertTransactionInput): Promise<void> {
  const db = await getDatabase();
  const ts = nowIso();
  await db.runAsync(
    `INSERT INTO transactions (id, type, currency, amount_minor, category_id, title, note, date, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      generateId('txn'),
      input.type,
      input.currency,
      Math.round(input.amountMinor),
      input.categoryId,
      input.title.trim(),
      (input.note ?? '').trim(),
      input.date,
      ts,
      ts,
    ]
  );
}

export async function updateTransaction(id: string, input: UpsertTransactionInput): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE transactions
     SET type = ?, currency = ?, amount_minor = ?, category_id = ?, title = ?, note = ?, date = ?, updated_at = ?
     WHERE id = ?;`,
    [
      input.type,
      input.currency,
      Math.round(input.amountMinor),
      input.categoryId,
      input.title.trim(),
      (input.note ?? '').trim(),
      input.date,
      nowIso(),
      id,
    ]
  );
}

export async function deleteTransaction(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM transactions WHERE id = ?;', [id]);
}

export async function listSavingsGoals(currency?: CurrencyCode): Promise<SavingsGoal[]> {
  const db = await getDatabase();
  const rows = currency
    ? await db.getAllAsync<SavingsGoalRow>(
        'SELECT * FROM savings_goals WHERE currency = ? ORDER BY created_at DESC;',
        [currency]
      )
    : await db.getAllAsync<SavingsGoalRow>(
        'SELECT * FROM savings_goals ORDER BY created_at DESC;'
      );
  return rows.map(mapGoal);
}

export async function createSavingsGoal(input: {
  title: string;
  currency: CurrencyCode;
  targetMinor: number;
  deadline?: string | null;
  note?: string;
}): Promise<void> {
  const db = await getDatabase();
  const ts = nowIso();
  await db.runAsync(
    `INSERT INTO savings_goals (id, title, currency, target_minor, current_minor, deadline, note, created_at, updated_at)
     VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?);`,
    [
      generateId('goal'),
      input.title.trim(),
      input.currency,
      Math.round(input.targetMinor),
      input.deadline || null,
      (input.note ?? '').trim(),
      ts,
      ts,
    ]
  );
}

export async function updateSavingsGoal(
  id: string,
  input: { title: string; targetMinor: number; deadline?: string | null; note?: string }
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE savings_goals SET title = ?, target_minor = ?, deadline = ?, note = ?, updated_at = ? WHERE id = ?;`,
    [
      input.title.trim(),
      Math.round(input.targetMinor),
      input.deadline || null,
      (input.note ?? '').trim(),
      nowIso(),
      id,
    ]
  );
}

export async function deleteSavingsGoal(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM savings_goals WHERE id = ?;', [id]);
}

export async function addSavingsContribution(input: {
  goalId: string;
  amountMinor: number;
  date: string;
  note?: string;
}): Promise<void> {
  const db = await getDatabase();
  const amt = Math.round(input.amountMinor);
  const ts = nowIso();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO savings_contributions (id, goal_id, amount_minor, date, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?);`,
      [generateId('scont'), input.goalId, amt, input.date, (input.note ?? '').trim(), ts]
    );
    await db.runAsync(
      `UPDATE savings_goals SET current_minor = current_minor + ?, updated_at = ? WHERE id = ?;`,
      [amt, ts, input.goalId]
    );
  });
}

export async function listContributionsForGoal(goalId: string): Promise<SavingsContribution[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<SavingsContribRow>(
    'SELECT * FROM savings_contributions WHERE goal_id = ? ORDER BY date DESC, created_at DESC;',
    [goalId]
  );
  return rows.map((r) => ({
    id: r.id,
    goalId: r.goal_id,
    amountMinor: r.amount_minor,
    date: r.date,
    note: r.note,
    createdAt: r.created_at,
  }));
}

/**
 * Computes financial summary strictly for a single currency — never mixing USD & SLSH.
 */
export async function getCurrencySummary(
  currency: CurrencyCode,
  monthKey: string = currentMonthKey()
): Promise<CurrencySummary> {
  const db = await getDatabase();

  const totalRow = await db.getFirstAsync<{ inc: number | null; exp: number | null }>(
    `SELECT
       SUM(CASE WHEN type = 'income' THEN amount_minor ELSE 0 END) AS inc,
       SUM(CASE WHEN type = 'expense' THEN amount_minor ELSE 0 END) AS exp
     FROM transactions WHERE currency = ?;`,
    [currency]
  );

  const monthRow = await db.getFirstAsync<{ inc: number | null; exp: number | null }>(
    `SELECT
       SUM(CASE WHEN type = 'income' THEN amount_minor ELSE 0 END) AS inc,
       SUM(CASE WHEN type = 'expense' THEN amount_minor ELSE 0 END) AS exp
     FROM transactions WHERE currency = ? AND substr(date, 1, 7) = ?;`,
    [currency, monthKey]
  );

  const goalRow = await db.getFirstAsync<{ target: number | null; saved: number | null }>(
    `SELECT SUM(target_minor) AS target, SUM(current_minor) AS saved
     FROM savings_goals WHERE currency = ?;`,
    [currency]
  );

  const totalIncomeMinor = totalRow?.inc ?? 0;
  const totalExpenseMinor = totalRow?.exp ?? 0;
  const monthIncomeMinor = monthRow?.inc ?? 0;
  const monthExpenseMinor = monthRow?.exp ?? 0;
  const monthNetMinor = monthIncomeMinor - monthExpenseMinor;
  const monthSavingsRate =
    monthIncomeMinor > 0 ? Math.round((monthNetMinor / monthIncomeMinor) * 100) : null;

  return {
    currency,
    totalIncomeMinor,
    totalExpenseMinor,
    balanceMinor: totalIncomeMinor - totalExpenseMinor,
    monthIncomeMinor,
    monthExpenseMinor,
    monthNetMinor,
    monthSavingsRate,
    totalSavingsGoalsMinor: goalRow?.target ?? 0,
    totalSavedMinor: goalRow?.saved ?? 0,
  };
}

export async function getSpendingByCategory(
  currency: CurrencyCode,
  monthKey: string
): Promise<Array<{ categoryName: string; color: string; totalMinor: number }>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    category_name: string | null;
    color: string | null;
    total: number;
  }>(
    `SELECT
       COALESCE(c.name, 'Uncategorized') AS category_name,
       COALESCE(c.color, '#64748B') AS color,
       SUM(t.amount_minor) AS total
     FROM transactions t
     LEFT JOIN categories c ON c.id = t.category_id
     WHERE t.currency = ? AND t.type = 'expense' AND substr(t.date, 1, 7) = ?
     GROUP BY COALESCE(c.name, 'Uncategorized'), COALESCE(c.color, '#64748B')
     ORDER BY total DESC;`,
    [currency, monthKey]
  );
  return rows.map((r) => ({
    categoryName: r.category_name ?? 'Uncategorized',
    color: r.color ?? '#64748B',
    totalMinor: r.total ?? 0,
  }));
}

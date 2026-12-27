/**
 * Verifies the v1 -> v3 SQLite migration against a real SQLite engine.
 * Run: npx tsx scripts/verify-migration.ts   (Node 22+, uses built-in node:sqlite)
 */
import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert/strict';
import { runMigrations } from '../src/database/migrations';
import { SCHEMA_V1_STATEMENTS } from '../src/database/schema';
import { valueForColumn, isTableOptionalForVersion } from '../src/database/backupCompat';

type P = (string | number | null)[];

function adapter(raw: DatabaseSync) {
  return {
    getFirstAsync: async (sql: string, p: P = []) => raw.prepare(sql).get(...p) ?? null,
    getAllAsync: async (sql: string, p: P = []) => raw.prepare(sql).all(...p),
    execAsync: async (sql: string) => void raw.exec(sql),
    runAsync: async (sql: string, p: P = []) => raw.prepare(sql).run(...p),
    withTransactionAsync: async (fn: () => Promise<void>) => {
      raw.exec('BEGIN');
      try {
        await fn();
        raw.exec('COMMIT');
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
  };
}
const asDb = (raw: DatabaseSync) => adapter(raw) as never;
const version = (raw: DatabaseSync) =>
  (raw.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;
const count = (raw: DatabaseSync, t: string) =>
  (raw.prepare(`SELECT COUNT(*) c FROM ${t}`).get() as { c: number }).c;
let passed = 0;
const ok = (name: string) => {
  console.log(`  ok  ${name}`);
  passed++;
};

async function main() {
  // ---------- 1. Existing v1 install with real user data ----------
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON;');
  for (const s of SCHEMA_V1_STATEMENTS) raw.exec(s);
  raw.exec(`PRAGMA user_version = 1;`);
  const ts = '2026-12-01T08:00:00.000Z';
  raw.exec(`
    INSERT INTO settings VALUES ('theme','"light"','${ts}'),('exchange_rate_slsh_per_usd','9000','${ts}');
    INSERT INTO categories VALUES ('c1','Food','expense','x','#fff');
    INSERT INTO habits VALUES ('h1','Pray Fajr','', 'daily',1,'#00BFFF','x',0,'${ts}','${ts}');
    INSERT INTO habit_logs VALUES ('l1','h1','2026-12-01','completed','',  '${ts}');
    INSERT INTO transactions VALUES ('t1','expense','USD',1250,'c1','Lunch','','2026-12-01','${ts}','${ts}');
    INSERT INTO transactions VALUES ('t2','income','SLSH',500000,NULL,'Allowance','','2026-12-02','${ts}','${ts}');
    INSERT INTO journal_entries VALUES ('j1','2026-12-01','did X','','','learned Y','', '${ts}','${ts}');
    INSERT INTO tasks (id,title,priority,created_at,updated_at) VALUES ('k1','Study','high','${ts}','${ts}');
  `);
  const before = {
    habits: count(raw, 'habits'), logs: count(raw, 'habit_logs'), tx: count(raw, 'transactions'),
    journal: count(raw, 'journal_entries'), tasks: count(raw, 'tasks'),
  };

  await runMigrations(asDb(raw));

  assert.equal(version(raw), 3); ok('user_version bumped 1 -> 3');
  assert.deepEqual(
    { habits: count(raw, 'habits'), logs: count(raw, 'habit_logs'), tx: count(raw, 'transactions'),
      journal: count(raw, 'journal_entries'), tasks: count(raw, 'tasks') }, before);
  ok('all v1 rows preserved (habits, logs, transactions, journal, tasks)');
  assert.equal(
    (raw.prepare(`SELECT habit_group FROM habits WHERE id='h1'`).get() as { habit_group: string }).habit_group,
    'daily'
  );
  ok('existing habits receive the daily group default');
  const t1 = raw.prepare(`SELECT * FROM transactions WHERE id='t1'`).get() as Record<string, unknown>;
  assert.equal(t1.amount_minor, 1250); assert.equal(t1.currency, 'USD');
  const t2 = raw.prepare(`SELECT * FROM transactions WHERE id='t2'`).get() as Record<string, unknown>;
  assert.equal(t2.amount_minor, 500000); assert.equal(t2.currency, 'SLSH');
  ok('USD and SLSH amounts untouched and still separate');
  const j = raw.prepare(`SELECT * FROM journal_entries WHERE id='j1'`).get() as Record<string, unknown>;
  assert.equal(j.title, ''); assert.equal(j.tag, ''); assert.equal(j.accomplished, 'did X');
  ok("existing journal entry gains title='' tag='' and keeps its text");
  assert.equal((raw.prepare(`SELECT value FROM settings WHERE key='theme'`).get() as {value:string}).value, '"light"');
  assert.equal((raw.prepare(`SELECT value FROM settings WHERE key='exchange_rate_slsh_per_usd'`).get() as {value:string}).value, '9000');
  ok("user's existing settings not overwritten (theme, exchange rate)");
  for (const k of ['app_lock_enabled', 'quran_khatmah_pages'])
    assert.ok(raw.prepare(`SELECT 1 FROM settings WHERE key=?`).get(k));
  ok('new settings keys seeded (app_lock_enabled, quran_khatmah_pages)');
  assert.deepEqual(raw.prepare('PRAGMA foreign_key_check').all(), []); ok('foreign_key_check clean');
  assert.equal(count(raw, 'budgets'), 0); assert.equal(count(raw, 'transaction_templates'), 0);
  ok('new tables exist and are empty (no fake data)');

  // ---------- 2. Idempotent ----------
  const snapshot = JSON.stringify(raw.prepare('SELECT * FROM settings ORDER BY key').all());
  await runMigrations(asDb(raw));
  assert.equal(version(raw), 3);
  assert.equal(JSON.stringify(raw.prepare('SELECT * FROM settings ORDER BY key').all()), snapshot);
  ok('re-running migrations is a no-op');

  // ---------- 3. Constraints on new tables ----------
  raw.prepare(`INSERT INTO budgets VALUES ('b1','USD','c1','2026-12',20000,?)`).run(ts);
  assert.throws(() => raw.prepare(`INSERT INTO budgets VALUES ('b2','USD','c1','2026-12',1,?)`).run(ts));
  ok('budget unique per (currency, category, month)');
  raw.prepare(`INSERT INTO budgets VALUES ('b3','SLSH','c1','2026-12',9000000,?)`).run(ts);
  ok('same category can have separate USD and SLSH budgets');
  assert.throws(() => raw.prepare(`INSERT INTO budgets VALUES ('b4','EUR','c1','2026-12',1,?)`).run(ts));
  assert.throws(() => raw.prepare(`INSERT INTO budgets VALUES ('b5','USD','c1','2027-01',0,?)`).run(ts));
  ok('invalid currency and zero limit rejected');
  raw.prepare(`INSERT INTO transaction_templates VALUES ('tp1','Lunch','expense','USD',300,'c1','',?)`).run(ts);
  raw.exec(`DELETE FROM categories WHERE id='c1'`);
  assert.equal(count(raw, 'budgets'), 0); ok('deleting a category cascades its budgets');
  assert.equal((raw.prepare(`SELECT category_id FROM transaction_templates WHERE id='tp1'`).get() as {category_id: unknown}).category_id, null);
  ok('deleting a category keeps templates (category set to NULL)');

  // ---------- 4. Fresh install ----------
  const fresh = new DatabaseSync(':memory:');
  fresh.exec('PRAGMA foreign_keys = ON;');
  await runMigrations(asDb(fresh));
  assert.equal(version(fresh), 2);
  const cols = (fresh.prepare('PRAGMA table_info(journal_entries)').all() as {name: string}[]).map((c) => c.name);
  assert.ok(cols.includes('title') && cols.includes('tag'));
  assert.equal(count(fresh, 'habits') + count(fresh, 'transactions') + count(fresh, 'journal_entries'), 0);
  assert.equal(count(fresh, 'categories'), 13);
  ok('fresh install reaches v2 with 13 default categories and zero user rows');

  // ---------- 5. Old (v1) backup restore compatibility ----------
  assert.equal(isTableOptionalForVersion('budgets', 1), true);
  assert.equal(isTableOptionalForVersion('budgets', 2), false);
  assert.equal(isTableOptionalForVersion('habits', 1), false);
  ok('v1 backups may omit budgets/templates; v2 backups may not; core tables always required');
  const v1Row = { id: 'j9', date: '2026-11-30', accomplished: 'a', failed_to_accomplish: '', mistakes: '', learned: '', improve_tomorrow: '', created_at: ts, updated_at: ts };
  const jcols = ['id','date','title','tag','accomplished','failed_to_accomplish','mistakes','learned','improve_tomorrow','created_at','updated_at'];
  const insert = `INSERT INTO journal_entries (${jcols.join(',')}) VALUES (${jcols.map(() => '?').join(',')})`;
  assert.throws(() => fresh.prepare(insert).run(...jcols.map((c) => (v1Row as Record<string, unknown>)[c] ?? null) as P));
  ok('(control) old restore logic would have failed with NOT NULL on title');
  fresh.prepare(insert).run(...jcols.map((c) => valueForColumn('journal_entries', c, v1Row)) as P);
  assert.equal((fresh.prepare(`SELECT title FROM journal_entries WHERE id='j9'`).get() as {title: string}).title, '');
  ok('restoring a v1 journal row now succeeds with title/tag defaulted to empty');

  console.log(`\n${passed} checks passed`);
}
main().catch((e) => { console.error('FAILED:', e); process.exit(1); });

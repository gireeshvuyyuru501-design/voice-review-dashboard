import { DatabaseSync } from 'node:sqlite';
import { Pool } from 'pg';
import { simulate, type Decision, type Scenario, type Session } from './scenarios.ts';

const schema = `CREATE TABLE IF NOT EXISTS voice_review_sessions (
  id TEXT PRIMARY KEY, scenario TEXT NOT NULL CHECK (scenario IN ('available','timeout')),
  created_at TEXT NOT NULL, decision TEXT CHECK (decision IN ('approve','escalate')), decided_at TEXT
)`;
type Row = { id: string; scenario: Scenario; created_at: string; decision: Decision | null; decided_at: string | null };
let postgres: Pool | undefined;
let sqlite: DatabaseSync | undefined;
let initialized: Promise<unknown> | undefined;

async function query(sql: string, values: string[] = []): Promise<Row[]> {
  if (process.env.DATABASE_URL) {
    postgres ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 2, connectionTimeoutMillis: 5000 });
    initialized ??= postgres.query(schema).catch((error: unknown) => { initialized = undefined; throw error; });
    await initialized;
    return (await postgres.query<Row>(sql, values)).rows;
  }
  if (process.env.VERCEL) throw new Error('DATABASE_URL is required on Vercel');
  if (!sqlite) {
    sqlite = new DatabaseSync(process.env.SQLITE_PATH || 'voice-review.sqlite');
    sqlite.exec(schema);
  }
  return sqlite.prepare(sql.replace(/\$\d+/g, '?')).all(...values) as Row[];
}

function hydrate(row: Row): Session {
  const session = simulate(row.scenario, row.id, row.created_at);
  if (row.decision && row.decided_at) session.audit.push({ decision: row.decision, recordedAt: row.decided_at });
  return session;
}

export async function createSession(scenario: Scenario) {
  const [row] = await query('INSERT INTO voice_review_sessions (id,scenario,created_at) VALUES ($1,$2,$3) RETURNING *',
    [crypto.randomUUID(), scenario, new Date().toISOString()]);
  return hydrate(row);
}

export async function getSession(id: string) {
  const [row] = await query('SELECT * FROM voice_review_sessions WHERE id=$1', [id]);
  return row ? hydrate(row) : null;
}

export async function saveDecision(id: string, decision: Decision) {
  const [row] = await query(
    "UPDATE voice_review_sessions SET decision=$1, decided_at=$2 WHERE id=$3 AND scenario='timeout' AND decision IS NULL RETURNING *",
    [decision, new Date().toISOString(), id]);
  return row ? hydrate(row) : null;
}

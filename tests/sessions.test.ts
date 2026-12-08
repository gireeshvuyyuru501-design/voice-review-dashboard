import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSession, getSession, saveDecision } from '../lib/store.ts';

process.env.SQLITE_PATH = ':memory:';
delete process.env.DATABASE_URL;
delete process.env.VERCEL;

test('available ledger resolves without a review case', async () => {
  const session = await createSession('available');
  assert.match(session.tool.result, /pending/);
  assert.equal(session.reason, null);
  assert.equal(await saveDecision(session.id, 'approve'), null);
});

test('timeout opens a case and saves exactly one decision on reread', async () => {
  const session = await createSession('timeout');
  assert.match(session.reason ?? '', /Ledger unavailable/);
  assert.deepEqual(session.audit, []);
  const decisions = await Promise.all([
    saveDecision(session.id, 'approve'),
    saveDecision(session.id, 'escalate'),
  ]);
  const [winner] = decisions.filter(Boolean);
  assert.equal(decisions.filter(Boolean).length, 1);
  assert.equal(winner?.audit.length, 1);
  assert.ok(Number.isFinite(Date.parse(winner?.audit[0].recordedAt ?? '')));
  assert.deepEqual((await getSession(session.id))?.audit, winner?.audit);
});

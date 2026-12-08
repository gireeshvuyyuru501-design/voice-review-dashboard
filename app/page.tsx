'use client';

import { useEffect, useState } from 'react';
import type { Decision, Scenario, Session } from '../lib/scenarios';

const key = 'voice-review-session-ids';
const status = (session: Session) => session.audit.length ? 'Reviewed' : session.reason ? 'Needs review' : 'Resolved';

async function api(url: string, options?: RequestInit): Promise<Session> {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'The request failed.');
  return data;
}

export default function Desk() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selected, setSelected] = useState<string>();
  const [busy, setBusy] = useState(true);
  const [notice, setNotice] = useState('');
  const session = sessions.find(item => item.id === selected);
  useEffect(() => {
    const controller = new AbortController();
    async function restore() {
      try {
        const ids: string[] = JSON.parse(localStorage.getItem(key) ?? '[]');
        const results = await Promise.allSettled(ids.slice(0, 15).map(id => api('/api/sessions?id=' + encodeURIComponent(id), { signal: controller.signal })));
        if (controller.signal.aborted) return;
        const restored = results.flatMap(result => result.status === 'fulfilled' ? [result.value] : []);
        setSessions(restored);
        setSelected(restored[0]?.id);
        if (results.some(result => result.status === 'rejected')) setNotice('Some saved sessions could not be loaded.');
      } catch { if (!controller.signal.aborted) setNotice('Could not restore the session list.'); }
      finally { if (!controller.signal.aborted) setBusy(false); }
    }
    void restore();
    return () => controller.abort();
  }, []);

  async function run(scenario: Scenario) {
    setBusy(true);
    setNotice('');
    try {
      const created = await api('/api/sessions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scenario }) });
      const next = [created, ...sessions].slice(0, 15);
      setSessions(next);
      setSelected(created.id);
      localStorage.setItem(key, JSON.stringify(next.map(item => item.id)));
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not start a session.'); }
    finally { setBusy(false); }
  }

  async function decide(decision: Decision, id: string) {
    setBusy(true);
    setNotice('');
    try {
      const saved = await api('/api/sessions', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, decision }) });
      setSessions(items => items.map(item => item.id === id ? saved : item));
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not save the decision.'); }
    finally { setBusy(false); }
  }

  function replay() {
    if (!session || !('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    for (const line of session.transcript) speechSynthesis.speak(new SpeechSynthesisUtterance(line.text));
  }

  return <main>
    <header><div><p className="kicker">Loan payment agent · Synthetic demo</p><h1>Voice Review Desk</h1><p>Run a sample call, inspect its tool trace, and record a reviewer decision.</p></div></header>
    <div className="controls">
      <button disabled={busy} onClick={() => void run('available')}>Run successful lookup</button>
      <button disabled={busy} className="primary" onClick={() => void run('timeout')}>Simulate ledger timeout</button>
    </div>
    <p className="notice" role="status">{notice || (busy ? 'Working…' : '')}</p>
    <div className="grid">
      <aside className="panel" aria-label="Session queue"><h2>Session queue <small>{sessions.length}</small></h2>
        {sessions.length === 0 && <p>Run a sample call to create a session.</p>}
        {sessions.map(item => <button className="row" key={item.id} aria-pressed={item.id === selected} onClick={() => setSelected(item.id)}>
          <strong>{item.scenario === 'timeout' ? 'Ledger timeout' : 'Payment lookup'}</strong><span>{status(item)}</span>
        </button>)}
      </aside>
      <section className="panel detail" aria-label="Session detail">
        {session ? <>
          <div className="detail-head"><div><p className="kicker">Session {session.id.slice(0, 8)}</p><h2>Call transcript</h2></div><span className="badge">{status(session)}</span></div>
          {session.transcript.map(line => <div className="message" key={line.speaker}><strong>{line.speaker}</strong><p>{line.text}</p></div>)}
          <button onClick={replay}>Play sample audio</button>
          <h3>Tool trace</h3><div className="trace"><code>{session.tool.name}</code><p>{session.tool.result}</p></div>
          {session.reason && <><h3>Review handoff</h3><p>{session.reason}</p></>}
          {session.reason && !session.audit.length && <div className="controls">
            <button disabled={busy} className="primary" onClick={() => void decide('approve', session.id)}>Approve handoff</button>
            <button disabled={busy} onClick={() => void decide('escalate', session.id)}>Escalate case</button>
          </div>}
          <h3>Audit history</h3>
          {session.audit.length ? session.audit.map(entry => <p key={entry.recordedAt}><strong>{entry.decision === 'approve' ? 'Approved handoff' : 'Escalated case'}</strong> · <time dateTime={entry.recordedAt}>{new Date(entry.recordedAt).toLocaleString()}</time></p>)
            : <p>No reviewer decision recorded.</p>}
        </> : <><h2>Session detail</h2><p>Select a session to see the transcript and tool result.</p></>}
      </section>
    </div>
  </main>;
}

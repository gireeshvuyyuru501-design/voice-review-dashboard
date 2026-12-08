export type Scenario = 'available' | 'timeout';
export type Decision = 'approve' | 'escalate';
export interface AuditEntry { decision: Decision; recordedAt: string }
export interface Session {
  id: string; scenario: Scenario; createdAt: string;
  transcript: { speaker: string; text: string }[];
  tool: { name: string; result: string };
  reason: string | null;
  audit: AuditEntry[];
}
export const isScenario = (value: unknown): value is Scenario => value === 'available' || value === 'timeout';
export const isDecision = (value: unknown): value is Decision => value === 'approve' || value === 'escalate';

export function simulate(scenario: Scenario, id: string, createdAt: string): Session {
  const timeout = scenario === 'timeout';
  return {
    id, scenario, createdAt,
    transcript: [
      { speaker: 'Caller', text: 'Can you check if my loan payment posted?' },
      { speaker: 'Agent', text: timeout
        ? 'I could not verify your payment. I opened a case for review.'
        : 'Your synthetic $325 payment is pending. I cannot promise a posting date.' },
    ],
    tool: { name: 'lookup_payment_status', result: timeout ? 'Simulated ledger timeout' : 'DEMO-PMT-001 · pending · $325.00' },
    reason: timeout ? 'Ledger unavailable · DEMO-POLICY-02' : null,
    audit: [],
  };
}

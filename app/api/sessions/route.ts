import { isDecision, isScenario } from '../../../lib/scenarios';
import { createSession, getSession, saveDecision } from '../../../lib/store';

export const runtime = 'nodejs';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const error = (message: string, status: number) => Response.json({ error: message }, { status });
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get('id');
  if (!id || !uuid.test(id)) return error('A valid session ID is required.', 400);
  try {
    const session = await getSession(id);
    return session ? Response.json(session, { headers: { 'Cache-Control': 'no-store' } }) : error('Session not found.', 404);
  } catch { return error('Storage unavailable. Check your database configuration.', 503); }
}
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!isScenario(body?.scenario)) return error('Choose available or timeout.', 400);
  try { return Response.json(await createSession(body.scenario), { status: 201 }); }
  catch { return error('Storage unavailable. Check your database configuration.', 503); }
}
export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== 'string' || !uuid.test(body.id) || !isDecision(body.decision)) {
    return error('A valid session ID and decision are required.', 400);
  }
  try {
    const saved = await saveDecision(body.id, body.decision);
    if (saved) return Response.json(saved);
    return (await getSession(body.id))
      ? error('This session does not have an open review.', 409)
      : error('Session not found.', 404);
  } catch { return error('Storage unavailable. Check your database configuration.', 503); }
}

import { NextResponse } from 'next/server';
import { resolveKey, savePlaybook, DbUnavailable } from '@/lib/playbooks';
import { isUnlocked } from '@/lib/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// sendBeacon can only POST, so the last-gasp save when a tab is hidden lands
// here. It carries the same version guard as a normal save, so a backgrounded
// tab can never roll back newer work from another device.
export async function POST(req: Request, ctx: { params: Promise<{ key: string }> }) {
  const { key } = await ctx.params;

  let body: { data?: unknown; version?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'bad_json' }, { status: 400 });
  }

  try {
    const target = await resolveKey(key);
    if (target?.isDefault && !(await isUnlocked())) {
      return NextResponse.json({ error: 'locked' }, { status: 401 });
    }
    const result = await savePlaybook(key, body?.data, body?.version ?? null);
    if (result.ok) return NextResponse.json({ ok: true, version: result.version });
    return NextResponse.json({ error: result.reason }, { status: result.reason === 'conflict' ? 409 : 400 });
  } catch (e) {
    if (e instanceof DbUnavailable) {
      return NextResponse.json({ error: 'unavailable' }, { status: 503 });
    }
    throw e;
  }
}

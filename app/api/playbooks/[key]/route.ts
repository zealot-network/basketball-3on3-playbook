import { NextResponse } from 'next/server';
import { resolveKey, savePlaybook, DbUnavailable } from '@/lib/playbooks';
import { isUnlocked } from '@/lib/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_req: Request, ctx: { params: Promise<{ key: string }> }) {
  const { key } = await ctx.params;

  let found;
  try {
    found = await resolveKey(key);
  } catch (e) {
    if (e instanceof DbUnavailable) {
      return NextResponse.json({ error: 'unavailable' }, { status: 503 });
    }
    throw e;
  }
  if (!found) return NextResponse.json({ error: 'not_found' }, { status: 404 });

  return NextResponse.json({
    mode: found.mode,
    data: found.data,
    version: found.version,
    // Only a coach is ever told the view link.
    viewKey: found.mode === 'edit' ? found.viewKey : undefined,
  });
}

export async function PUT(req: Request, ctx: { params: Promise<{ key: string }> }) {
  const { key } = await ctx.params;

  let body: { data?: unknown; version?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'bad_json' }, { status: 400 });
  }

  let result;
  try {
    const target = await resolveKey(key);
    // The coach's own (default) playbook is public to view, so its edits are
    // additionally gated by the coach code. Other coaches' playbooks are
    // protected by their secret edit links alone.
    if (target?.isDefault && !(await isUnlocked())) {
      return NextResponse.json({ error: 'locked' }, { status: 401 });
    }
    result = await savePlaybook(key, body?.data, body?.version ?? null);
  } catch (e) {
    if (e instanceof DbUnavailable) {
      return NextResponse.json({ error: 'unavailable' }, { status: 503 });
    }
    throw e;
  }

  if (result.ok) return NextResponse.json({ ok: true, version: result.version });

  if (result.reason === 'conflict') {
    // Hand back the newer document so the editor can merge rather than clobber.
    return NextResponse.json(
      { error: 'conflict', data: result.current?.data, version: result.current?.version },
      { status: 409 }
    );
  }

  const status =
    result.reason === 'not_found' ? 404 : result.reason === 'read_only' ? 403 : 422;
  return NextResponse.json({ error: result.reason }, { status });
}

import { NextResponse } from 'next/server';
import { codeMatches, unlock, rateLimit, clearAttempts, adminCodeConfigured } from '@/lib/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!adminCodeConfigured()) return NextResponse.json({ ok: true });

  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown';

  const gate = rateLimit(ip);
  if (!gate.allowed) {
    return NextResponse.json(
      { error: 'too_many_attempts', retryAfter: gate.retryAfter },
      { status: 429 }
    );
  }

  let code: unknown;
  try {
    code = (await req.json())?.code;
  } catch {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  }

  if (!codeMatches(code)) {
    return NextResponse.json({ error: 'wrong_code' }, { status: 401 });
  }

  clearAttempts(ip);
  await unlock();
  return NextResponse.json({ ok: true });
}

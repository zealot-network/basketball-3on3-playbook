import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { makeId, makeKey } from '@/lib/keys';
import { limit, ipOf } from '@/lib/ratelimit';
import { seedData, validStore } from '@/lib/playbook-data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Create a playbook, optionally seeded with an imported backup. Open to any
// coach — their secret edit link is their ownership. Rate-limited so a script
// can't fill the database.
export async function POST(req: Request) {
  const gate = limit('create', ipOf(req), 10, 60 * 60 * 1000);
  if (!gate.allowed) {
    return NextResponse.json(
      { error: 'too_many_playbooks', retryAfter: gate.retryAfter },
      { status: 429 }
    );
  }

  let incoming: unknown = null;
  try {
    const body = await req.json();
    incoming = body?.data ?? null;
  } catch {
    // no body is fine — start from the samples
  }

  const data = validStore(incoming) ? incoming : seedData();
  const id = makeId();
  const editKey = makeKey();
  const viewKey = makeKey();

  await sql()`
    INSERT INTO playbooks (id, edit_key, view_key, data)
    VALUES (${id}, ${editKey}, ${viewKey}, ${JSON.stringify(data)}::jsonb)
  `;

  return NextResponse.json({ id, editKey, viewKey, data }, { status: 201 });
}

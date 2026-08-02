import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { makeId, makeKey } from '@/lib/keys';
import { isUnlocked } from '@/lib/admin';
import { seedData, validStore } from '@/lib/playbook-data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Create a playbook. Optionally seeded with an imported backup. Coach-only:
// the landing page is behind the code, and this backstops direct API calls.
export async function POST(req: Request) {
  if (!(await isUnlocked())) {
    return NextResponse.json({ error: 'locked' }, { status: 401 });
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

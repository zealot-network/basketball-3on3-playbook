import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';

for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
  const m = line.match(/^([A-Z_]+)="?(.*?)"?$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}

const sql = neon(process.env.DATABASE_URL);

await sql`
  CREATE TABLE IF NOT EXISTS playbooks (
    id          TEXT PRIMARY KEY,
    edit_key    TEXT NOT NULL,
    view_key    TEXT NOT NULL,
    title       TEXT NOT NULL DEFAULT 'Check-In',
    data        JSONB NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
  )
`;
await sql`CREATE INDEX IF NOT EXISTS playbooks_view_key_idx ON playbooks (view_key)`;

// Every save keeps the prior document, so a bad overwrite is always recoverable.
await sql`
  CREATE TABLE IF NOT EXISTS playbook_revisions (
    id          BIGSERIAL PRIMARY KEY,
    playbook_id TEXT NOT NULL REFERENCES playbooks(id) ON DELETE CASCADE,
    data        JSONB NOT NULL,
    saved_at    TIMESTAMPTZ NOT NULL DEFAULT now()
  )
`;
await sql`CREATE INDEX IF NOT EXISTS revisions_book_time_idx ON playbook_revisions (playbook_id, saved_at DESC)`;

const tables = await sql`
  SELECT table_name FROM information_schema.tables
  WHERE table_schema = 'public' ORDER BY table_name
`;
console.log('tables:', tables.map(t => t.table_name).join(', '));

const rt = await sql`SELECT now() AS t`;
console.log('db reachable, server time:', rt[0].t.toISOString());

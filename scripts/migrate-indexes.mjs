import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';
for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
  const m = line.match(/^([A-Z_]+)="?(.*?)"?$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}
const sql = neon(process.env.DATABASE_URL);
// Key lookups were sequential scans; these also enforce that a key is unique.
await sql`CREATE UNIQUE INDEX IF NOT EXISTS playbooks_edit_key_uidx ON playbooks (edit_key)`;
await sql`CREATE UNIQUE INDEX IF NOT EXISTS playbooks_view_key_uidx ON playbooks (view_key)`;
await sql`DROP INDEX IF EXISTS playbooks_view_key_idx`;
const idx = await sql`SELECT indexname FROM pg_indexes WHERE tablename='playbooks' ORDER BY indexname`;
console.log('indexes:', idx.map(r => r.indexname).join(', '));

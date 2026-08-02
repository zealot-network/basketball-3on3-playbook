import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';
import { seedData } from '../lib/playbook-data.js';

for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
  const m = line.match(/^([A-Z_]+)="?(.*?)"?$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}

const sql = neon(process.env.DATABASE_URL);

await sql`ALTER TABLE playbooks ADD COLUMN IF NOT EXISTS is_default boolean NOT NULL DEFAULT false`;
// at most one default, enforced by the database itself
await sql`CREATE UNIQUE INDEX IF NOT EXISTS playbooks_default_uidx ON playbooks (is_default) WHERE is_default`;

const existing = await sql`SELECT id FROM playbooks WHERE is_default LIMIT 1`;
if (existing.length) {
  console.log('default playbook already set:', existing[0].id);
} else {
  const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
  const makeKey = (n = 22) =>
    Array.from({ length: n }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('');
  const id = makeKey(12);
  await sql`
    INSERT INTO playbooks (id, edit_key, view_key, data, is_default)
    VALUES (${id}, ${makeKey()}, ${makeKey()}, ${JSON.stringify(seedData())}::jsonb, true)
  `;
  console.log('created default playbook:', id);
}

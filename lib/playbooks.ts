import { sql } from './db';
import { validStore } from './playbook-data';

export type Mode = 'edit' | 'view';

export type Resolved = {
  id: string;
  mode: Mode;
  data: unknown;
  viewKey: string;
  version: string;
  isDefault: boolean;
};

export class DbUnavailable extends Error {}

type Row = {
  id: string;
  edit_key: string;
  view_key: string;
  data: unknown;
  version: string;
  is_default: boolean;
};

/**
 * Resolve a secret link. Returns null when the key is genuinely unknown, and
 * throws DbUnavailable when we simply could not ask — the caller must tell
 * those apart, because "your playbook is gone" and "we can't reach the
 * database right now" are very different things to show a coach.
 */
export async function resolveKey(key: string): Promise<Resolved | null> {
  if (typeof key !== 'string' || key.length < 8 || key.length > 64) return null;

  let rows: Row[];
  try {
    rows = (await sql()`
      SELECT id, edit_key, view_key, data, updated_at::text AS version, is_default
      FROM playbooks
      WHERE edit_key = ${key} OR view_key = ${key}
      LIMIT 1
    `) as unknown as Row[];
  } catch (cause) {
    throw new DbUnavailable('playbook lookup failed', { cause });
  }

  const row = rows[0];
  if (!row) return null;

  return {
    id: row.id,
    mode: row.edit_key === key ? 'edit' : 'view',
    data: row.data,
    viewKey: row.view_key,
    version: row.version,
    isDefault: row.is_default,
  };
}

/** The playbook the homepage shows — the coach's own plays. */
export async function getDefault(): Promise<Resolved | null> {
  let rows: Row[];
  try {
    rows = (await sql()`
      SELECT id, edit_key, view_key, data, updated_at::text AS version, is_default
      FROM playbooks
      WHERE is_default
      LIMIT 1
    `) as unknown as Row[];
  } catch (cause) {
    throw new DbUnavailable('default playbook lookup failed', { cause });
  }
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    mode: 'edit',
    data: row.data,
    viewKey: row.view_key,
    version: row.version,
    isDefault: true,
  };
}

/** The edit key of the default playbook, for the unlocked homepage editor. */
export async function getDefaultEditKey(): Promise<string | null> {
  try {
    const rows = (await sql()`
      SELECT edit_key FROM playbooks WHERE is_default LIMIT 1
    `) as unknown as { edit_key: string }[];
    return rows[0]?.edit_key ?? null;
  } catch (cause) {
    throw new DbUnavailable('default playbook lookup failed', { cause });
  }
}

export type SaveResult =
  | { ok: true; version: string }
  | { ok: false; reason: 'not_found' | 'read_only' | 'invalid' | 'conflict'; current?: Resolved };

/**
 * Save with optimistic concurrency. `expected` is the version the editor was
 * looking at; if the row moved on since then, another device saved first and we
 * refuse rather than silently flattening their work.
 */
export async function savePlaybook(
  key: string,
  data: unknown,
  expected?: string | null
): Promise<SaveResult> {
  if (!validStore(data)) return { ok: false, reason: 'invalid' };

  const found = await resolveKey(key);
  if (!found) return { ok: false, reason: 'not_found' };
  if (found.mode !== 'edit') return { ok: false, reason: 'read_only' };

  if (expected && expected !== found.version) {
    return { ok: false, reason: 'conflict', current: found };
  }

  // Snapshot the outgoing document first so any bad save stays recoverable.
  await sql()`
    INSERT INTO playbook_revisions (playbook_id, data)
    SELECT id, data FROM playbooks WHERE id = ${found.id}
  `;

  // The version token is Postgres's own text rendering of updated_at, so the
  // guard compares apples to apples at full microsecond precision.
  const updated = (await sql()`
    UPDATE playbooks
    SET data = ${JSON.stringify(data)}::jsonb, updated_at = now()
    WHERE id = ${found.id}
      AND (${expected ?? null}::text IS NULL OR updated_at::text = ${expected ?? null})
    RETURNING updated_at::text AS version
  `) as unknown as { version: string }[];

  if (!updated[0]) {
    const current = await resolveKey(key);
    return { ok: false, reason: 'conflict', current: current ?? undefined };
  }

  await sql()`
    DELETE FROM playbook_revisions
    WHERE playbook_id = ${found.id}
      AND id NOT IN (
        SELECT id FROM playbook_revisions
        WHERE playbook_id = ${found.id}
        ORDER BY saved_at DESC
        LIMIT 200
      )
  `;

  return { ok: true, version: updated[0].version };
}

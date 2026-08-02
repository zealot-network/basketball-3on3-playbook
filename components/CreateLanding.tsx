'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function CreateLanding() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState('');

  async function create(data?: unknown) {
    setBusy(true);
    setErr('');
    try {
      const res = await fetch('/api/playbooks', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ data: data ?? null }),
      });
      if (!res.ok) throw new Error();
      const out = await res.json();
      router.push(`/c/${out.editKey}`);
    } catch {
      setErr('Couldn’t create the playbook. Check your connection and try again.');
      setBusy(false);
    }
  }

  function importFile(file: File) {
    const r = new FileReader();
    r.onload = () => {
      try {
        create(JSON.parse(String(r.result)));
      } catch {
        setErr('That file isn’t a playbook backup.');
      }
    };
    r.readAsText(file);
  }

  return (
    <main className="landing">
      <div className="landinner">
        <p className="eyebrow">3×3 half-court playbook</p>
        <h1>Check-In</h1>
        <p className="lede">
          Your Spread and Top sets, animated. Build the plays once, then pull them up on any device
          — the bench, the car, the kitchen table. Everything syncs automatically.
        </p>

        <div className="landbtns">
          <button className="primary" disabled={busy} onClick={() => create()}>
            {busy ? 'Setting up…' : 'Start a new playbook'}
          </button>
          <button className="ghost" disabled={busy} onClick={() => setPasting((v) => !v)}>
            Bring over my plays
          </button>
        </div>

        {pasting && (
          <div className="importbox">
            <p className="importhow">
              In your old playbook, open the editor (✎) → <b>Backup / restore</b> → <b>Copy text</b>.
              Paste it below. Or use the backup file instead.
            </p>
            <textarea
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              placeholder="Paste your backup here…"
              aria-label="Paste your playbook backup"
            />
            <div className="importbtns">
              <button
                className="primary"
                disabled={busy || !pasted.trim()}
                onClick={() => {
                  try {
                    create(JSON.parse(pasted));
                  } catch {
                    setErr('That doesn’t look like a playbook backup. Copy the whole text.');
                  }
                }}
              >
                {busy ? 'Bringing them over…' : 'Bring in these plays'}
              </button>
              <label className="filebtn">
                Use a file instead
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) importFile(f);
                  }}
                />
              </label>
            </div>
          </div>
        )}

        {err && <p className="err">{err}</p>}

        <p className="fine">
          Already have a playbook? Open your coaching link — it&apos;s the one you bookmarked.
          Losing it means losing access, so keep it somewhere safe.
        </p>
      </div>
    </main>
  );
}

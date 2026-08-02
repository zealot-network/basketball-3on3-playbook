'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminGate() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const res = await fetch('/api/unlock', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      if (res.ok) {
        router.refresh();
        return;
      }
      const body = await res.json().catch(() => ({}));
      setErr(
        body.error === 'too_many_attempts'
          ? `Too many tries. Wait ${Math.ceil((body.retryAfter ?? 60) / 60)} minutes and try again.`
          : 'That code isn’t right.'
      );
    } catch {
      setErr('Couldn’t check the code. Check your connection.');
    }
    setBusy(false);
  }

  return (
    <main className="landing">
      <form className="landinner" onSubmit={submit}>
        <p className="eyebrow">Coach access</p>
        <h1>Enter code</h1>
        <p className="lede">
          This playbook is editable by coaches only. Players and parents use the view link and need
          no code.
        </p>
        <input
          className="codeinput"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          aria-label="Coach code"
          placeholder="••••"
        />
        <div className="landbtns">
          <button className="primary" type="submit" disabled={busy || !code.trim()}>
            {busy ? 'Checking…' : 'Unlock'}
          </button>
        </div>
        {err && <p className="err">{err}</p>}
      </form>
    </main>
  );
}

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { mountPlaybook, type PlaybookHandle } from '@/lib/engine';

type SaveState = 'idle' | 'saving' | 'saved' | 'retrying' | 'merged';

const MIRROR = 'bb3.unsaved.v1';

export default function Playbook({
  playKey,
  initialStore,
  initialVersion,
  readOnly,
  viewKey,
  shareHref,
  unlockHref,
  newHref,
}: {
  playKey: string;
  initialStore: unknown;
  initialVersion: string;
  readOnly: boolean;
  viewKey?: string;
  /** Override the link handed to the team (the homepage shares itself). */
  shareHref?: string;
  /** Where a coach goes to enter the code (read-only homepage only). */
  unlockHref?: string;
  /** Where a visiting coach can start their own playbook. */
  newHref?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<PlaybookHandle | null>(null);
  const versionRef = useRef(initialVersion);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [showShare, setShowShare] = useState(false);
  const [copied, setCopied] = useState(false);

  // Mount the engine exactly once. initialStore is a fresh object on every
  // server render, so it must not sit in the dependency list or any re-render
  // would tear down the editor mid-edit.
  const bootRef = useRef({ initialStore, readOnly });

  const onSaveRef = useRef<(next: unknown) => void>(() => {});

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const handle = mountPlaybook(host, {
      initialStore: bootRef.current.initialStore,
      readOnly: bootRef.current.readOnly,
      onSave: (next: unknown) => onSaveRef.current(next),
    });
    handleRef.current = handle;
    return () => {
      handleRef.current = null;
      handle.destroy();
    };
  }, []);

  const flushRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (readOnly) return;

    let pending: unknown = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let retry: ReturnType<typeof setTimeout> | null = null;
    let inFlight = false;
    let attempt = 0;
    let dead = false;

    // Keep unsent work on the device so a crash or a closed laptop can't lose
    // it, and so it can actually be read back on the next visit.
    const mirror = (v: unknown) => {
      try {
        localStorage.setItem(
          MIRROR,
          JSON.stringify({ key: playKey, data: v, version: versionRef.current })
        );
      } catch {
        /* storage full or blocked — the server copy is still the real one */
      }
    };
    const clearMirror = () => {
      try {
        localStorage.removeItem(MIRROR);
      } catch {
        /* ignore */
      }
    };

    async function flush() {
      if (dead || inFlight || pending === null) return;
      const body = pending;
      inFlight = true;
      setSaveState(attempt > 0 ? 'retrying' : 'saving');

      try {
        const res = await fetch(`/api/playbooks/${playKey}`, {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ data: body, version: versionRef.current }),
        });

        if (res.ok) {
          const out = await res.json();
          versionRef.current = out.version ?? versionRef.current;
          // Only drop the edit if nothing newer arrived while it was in flight.
          if (pending === body) {
            pending = null;
            clearMirror();
            setSaveState('saved');
          }
          attempt = 0;
        } else if (res.status === 409) {
          // Another device saved first. Take their document rather than
          // flattening it, and surface that it happened.
          const out = await res.json();
          versionRef.current = out.version ?? versionRef.current;
          if (out.data && handleRef.current?.applyServerStore(out.data)) {
            pending = null;
            clearMirror();
            setSaveState('merged');
            attempt = 0;
          }
        } else if (res.status === 422 || res.status === 403 || res.status === 404) {
          // Retrying cannot fix these; keep the local copy and stop looping.
          mirror(body);
          setSaveState('retrying');
          attempt = 0;
          pending = null;
        } else {
          throw new Error(`save failed: ${res.status}`);
        }
      } catch {
        // Network or 5xx: keep the edit and back off instead of spinning.
        mirror(body);
        setSaveState('retrying');
        attempt = Math.min(attempt + 1, 6);
        const delay = Math.min(30000, 1000 * 2 ** (attempt - 1));
        if (retry) clearTimeout(retry);
        retry = setTimeout(() => {
          if (!dead) flush();
        }, delay);
      } finally {
        inFlight = false;
        if (!dead && pending !== null && attempt === 0) flush();
      }
    }

    flushRef.current = flush;

    (async () => {
      let saved: { key?: string; data?: unknown; version?: string } | null = null;
      try {
        saved = JSON.parse(localStorage.getItem(MIRROR) ?? 'null');
      } catch {
        saved = null;
      }
      if (!saved || saved.key !== playKey || saved.data == null) return;
      try {
        const res = await fetch(`/api/playbooks/${playKey}`, {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ data: saved.data, version: saved.version ?? null }),
        });
        if (res.ok) {
          const out = await res.json();
          versionRef.current = out.version ?? versionRef.current;
          handleRef.current?.applyServerStore(saved.data);
          setSaveState('saved');
        }
        // 409 means the server moved on since that session — its copy wins.
        clearMirror();
      } catch {
        /* still offline; the mirror stays for next time */
      }
    })();

    onSaveRef.current = (next: unknown) => {
      pending = next;
      mirror(next);
      if (timer) clearTimeout(timer);
      timer = setTimeout(flush, 600);
    };

    // Only when the tab is actually going away — firing on 'visible' would let
    // a stale backgrounded tab push old plays over newer ones.
    const onHide = () => {
      if (document.visibilityState !== 'hidden') return;
      if (pending === null) return;
      try {
        navigator.sendBeacon?.(
          `/api/playbooks/${playKey}/beacon`,
          new Blob([JSON.stringify({ data: pending, version: versionRef.current })], {
            type: 'application/json',
          })
        );
      } catch {
        /* best effort */
      }
    };
    document.addEventListener('visibilitychange', onHide);

    return () => {
      dead = true;
      document.removeEventListener('visibilitychange', onHide);
      if (timer) clearTimeout(timer);
      if (retry) clearTimeout(retry);
    };
  }, [playKey, readOnly]);

  // Pick up edits made on another device when the coach returns to this tab.
  useEffect(() => {
    if (readOnly) return;
    const onFocus = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const res = await fetch(`/api/playbooks/${playKey}`, { cache: 'no-store' });
        if (!res.ok) return;
        const out = await res.json();
        if (out.version && out.version !== versionRef.current) {
          if (handleRef.current?.applyServerStore(out.data)) {
            versionRef.current = out.version;
            setSaveState('merged');
          }
        }
      } catch {
        /* offline — the retry loop still owns unsent work */
      }
    };
    document.addEventListener('visibilitychange', onFocus);
    return () => document.removeEventListener('visibilitychange', onFocus);
  }, [playKey, readOnly]);

  const copyShare = useCallback(async () => {
    const url = shareHref
      ? new URL(shareHref, window.location.origin).href
      : `${window.location.origin}/v/${viewKey}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }, [viewKey, shareHref]);

  const status: Record<SaveState, string> = {
    idle: 'Synced',
    saving: 'Saving…',
    saved: 'Saved to all your devices',
    retrying: 'Not saved yet — kept on this device, still trying',
    merged: 'Updated with newer plays from another device',
  };

  return (
    <div className="wrap">
      <div ref={hostRef} className="host" />

      <div className="statusbar">
        {readOnly ? (
          <>
            <span className="statustext viewonly">
              {unlockHref ? 'Team playbook — tap Run to watch a play' : 'View only — the coach edits this playbook'}
            </span>
            {unlockHref && (
              <span className="homelinks">
                <a href={unlockHref}>Coach code</a>
                {newHref && <a href={newHref}>Start your own</a>}
              </span>
            )}
          </>
        ) : (
          <>
            <span className={`dot ${saveState}`} aria-hidden="true" />
            <span className="statustext" role="status">
              {status[saveState]}
            </span>
            {viewKey && (
              <button className="sharebtn" onClick={() => setShowShare(true)}>
                Share with team
              </button>
            )}
          </>
        )}
      </div>

      {showShare && viewKey && (
        <div className="shareveil" onClick={() => setShowShare(false)}>
          <div className="sharesheet" onClick={(e) => e.stopPropagation()}>
            <h2>Share with players &amp; parents</h2>
            <p>
              This link lets anyone watch the plays run, but not change them. Your coaching link
              stays private — don&apos;t share the one in your address bar.
            </p>
            <input
              readOnly
              value={
                typeof window !== 'undefined'
                  ? shareHref
                    ? new URL(shareHref, window.location.origin).href
                    : `${window.location.origin}/v/${viewKey}`
                  : ''
              }
              onFocus={(e) => e.currentTarget.select()}
            />
            <div className="sharebtns">
              <button className="primary" onClick={copyShare}>
                {copied ? 'Copied ✓' : 'Copy link'}
              </button>
              {!shareHref && (
                <a className="openview" href={`/v/${viewKey}`} target="_blank" rel="noreferrer">
                  Open player view
                </a>
              )}
              <button onClick={() => setShowShare(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

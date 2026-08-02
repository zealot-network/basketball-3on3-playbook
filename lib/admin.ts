import { cookies } from 'next/headers';
import { createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE = 'pb_admin';
const MAX_AGE = 60 * 60 * 24 * 30; // a month — a coach shouldn't retype this every game

// The code itself never appears in this repository. It is read from the
// server environment (ADMIN_CODE), so the source can be public without
// giving the code away.
export function adminCodeConfigured() {
  return !!process.env.ADMIN_CODE;
}

function secret() {
  return process.env.ADMIN_CODE ?? '';
}

/** Cookie value is derived from the code, so a stolen cookie reveals nothing. */
function token() {
  return createHmac('sha256', secret()).update('admin-v1').digest('hex');
}

function sameString(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

export function codeMatches(input: unknown) {
  if (!adminCodeConfigured()) return false;
  if (typeof input !== 'string') return false;
  return sameString(input.trim(), secret());
}

export async function isUnlocked() {
  if (!adminCodeConfigured()) return true; // no code set → gate disabled
  const jar = await cookies();
  const got = jar.get(COOKIE)?.value;
  return !!got && sameString(got, token());
}

export async function unlock() {
  const jar = await cookies();
  jar.set(COOKIE, token(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE,
  });
}

// A four-digit code is only 10,000 guesses, so attempts must be throttled.
// In-memory is enough here: it is one coach on a small deployment, and the
// window resets on cold start rather than granting unlimited tries.
const attempts = new Map<string, { n: number; until: number }>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_TRIES = 8;

export function rateLimit(ip: string): { allowed: boolean; retryAfter: number } {
  const now = Date.now();
  const rec = attempts.get(ip);
  if (!rec || now > rec.until) {
    attempts.set(ip, { n: 1, until: now + WINDOW_MS });
    return { allowed: true, retryAfter: 0 };
  }
  rec.n += 1;
  if (rec.n > MAX_TRIES) {
    return { allowed: false, retryAfter: Math.ceil((rec.until - now) / 1000) };
  }
  return { allowed: true, retryAfter: 0 };
}

export function clearAttempts(ip: string) {
  attempts.delete(ip);
}

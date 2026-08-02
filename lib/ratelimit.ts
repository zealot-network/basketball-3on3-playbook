// Small in-memory limiter. Per-instance on serverless, which is fine here:
// it curbs bursts and scripted abuse without adding infrastructure a youth
// team's playbook doesn't need.
const buckets = new Map<string, { n: number; until: number }>();

export function limit(
  bucket: string,
  who: string,
  max: number,
  windowMs: number
): { allowed: boolean; retryAfter: number } {
  const k = `${bucket}:${who}`;
  const now = Date.now();
  const rec = buckets.get(k);
  if (!rec || now > rec.until) {
    buckets.set(k, { n: 1, until: now + windowMs });
    return { allowed: true, retryAfter: 0 };
  }
  rec.n += 1;
  if (rec.n > max) return { allowed: false, retryAfter: Math.ceil((rec.until - now) / 1000) };
  return { allowed: true, retryAfter: 0 };
}

export function ipOf(req: Request) {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown'
  );
}

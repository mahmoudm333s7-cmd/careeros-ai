export const DAILY_LIMIT = 3;
export const COOKIE_NAME = "careeros_uses";
export const WINDOW_MS = 24 * 60 * 60 * 1000;

interface Bucket {
  count: number;
  resetAt: number;
}

/**
 * Per-instance memory. On a serverless platform this resets whenever a new
 * instance starts, which is why the browser cookie below is also enforced. The
 * README says this plainly rather than claiming durable limiting.
 */
const buckets = new Map<string, Bucket>();

export function ipCheck(key: string, now: number = Date.now()): { count: number; resetAt: number } {
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    const fresh = { count: 0, resetAt: now + WINDOW_MS };
    buckets.set(key, fresh);
    return fresh;
  }
  return existing;
}

export function ipIncrement(key: string, now: number = Date.now()): Bucket {
  const bucket = ipCheck(key, now);
  bucket.count += 1;
  buckets.set(key, bucket);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
  }
  return bucket;
}

export interface CookieState {
  count: number;
  resetAt: number;
}

export function readCookie(raw: string | undefined, now: number = Date.now()): CookieState {
  if (!raw) return { count: 0, resetAt: now + WINDOW_MS };
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as { c?: unknown; r?: unknown };
    const count = typeof parsed.c === "number" && Number.isFinite(parsed.c) ? Math.max(0, Math.floor(parsed.c)) : 0;
    const resetAt = typeof parsed.r === "number" && Number.isFinite(parsed.r) ? parsed.r : now + WINDOW_MS;
    if (resetAt <= now) return { count: 0, resetAt: now + WINDOW_MS };
    return { count, resetAt };
  } catch {
    return { count: 0, resetAt: now + WINDOW_MS };
  }
}

export function serialiseCookie(state: CookieState): string {
  return encodeURIComponent(JSON.stringify({ c: state.count, r: state.resetAt }));
}

export interface LimitVerdict {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  used: number;
}

/** The stricter of the two counters wins. */
export function evaluate(ipCount: number, cookieCount: number, resetAt: number): LimitVerdict {
  const used = Math.max(ipCount, cookieCount);
  return {
    allowed: used < DAILY_LIMIT,
    remaining: Math.max(0, DAILY_LIMIT - used),
    resetAt,
    used,
  };
}

/**
 * Tiny in-memory token bucket per (ip + route).
 * Suitable for a single Vercel instance / dev. Swap for Upstash for multi-region.
 */
interface Bucket {
  tokens: number;
  last: number;
}
const store = new Map<string, Bucket>();

export interface RateLimitOptions {
  capacity: number;
  refillPerSec: number;
}

export function rateLimit(key: string, opts: RateLimitOptions = { capacity: 20, refillPerSec: 0.5 }) {
  const now = Date.now();
  const b = store.get(key) ?? { tokens: opts.capacity, last: now };
  const elapsed = (now - b.last) / 1000;
  b.tokens = Math.min(opts.capacity, b.tokens + elapsed * opts.refillPerSec);
  b.last = now;
  if (b.tokens < 1) {
    store.set(key, b);
    return { ok: false as const, retryAfter: Math.ceil((1 - b.tokens) / opts.refillPerSec) };
  }
  b.tokens -= 1;
  store.set(key, b);
  return { ok: true as const, retryAfter: 0 };
}

export function ipFromHeaders(h: Headers) {
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "anon"
  );
}

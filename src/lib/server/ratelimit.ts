// A small in-memory limit per IP address (per server instance; on Vercel each
// instance keeps its own count, so treat it as a brake, not a wall).
import "server-only";

const buckets = new Map<string, { count: number; since: number }>();

export function clientIp(req: Request) {
  return (req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local")
    .trim()
    .slice(0, 64);
}

/** Has this key used up `max` tries in the last `windowMs`? */
export function isLimited(key: string, max: number, windowMs: number): boolean {
  const record = buckets.get(key);
  if (record && Date.now() - record.since > windowMs) buckets.delete(key);
  return (buckets.get(key)?.count ?? 0) >= max;
}

export function countTry(key: string) {
  const record = buckets.get(key) ?? { count: 0, since: Date.now() };
  buckets.set(key, { count: record.count + 1, since: record.since });
  if (buckets.size > 10_000) buckets.clear(); // never grow without limit
}

export const clearTries = (key: string) => buckets.delete(key);

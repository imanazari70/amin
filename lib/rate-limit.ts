type Bucket = { count: number; resetAt: number };
const memory = new Map<string, Bucket>();

export async function enforceRateLimit(key: string, limit: number, windowSeconds: number) {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (redisUrl && redisToken) {
    const response = await fetch(`${redisUrl.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${redisToken}`, "Content-Type": "application/json" },
      body: JSON.stringify([["INCR", key], ["EXPIRE", key, windowSeconds]])
    });
    if (!response.ok) throw new Error("Rate-limit storage unavailable");
    const result = await response.json() as Array<{ result?: number; error?: string }>;
    const count = Number(result?.[0]?.result ?? 0);
    return { allowed: count <= limit, remaining: Math.max(0, limit - count) };
  }

  // Local fallback for development. On Vercel, configure Upstash for shared,
  // durable rate limiting across serverless instances.
  const now = Date.now();
  const current = memory.get(key);
  if (!current || current.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { allowed: true, remaining: limit - 1 };
  }
  current.count += 1;
  return { allowed: current.count <= limit, remaining: Math.max(0, limit - current.count) };
}


const intervalMemory = new Map<string, number>();
export async function acquireInterval(key: string, seconds: number) {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (redisUrl && redisToken) {
    const response = await fetch(`${redisUrl.replace(/\/$/, "")}/set/${encodeURIComponent(key)}/1?EX=${seconds}&NX`, {
      headers: { Authorization: `Bearer ${redisToken}` },
      cache: "no-store"
    });
    if (!response.ok) throw new Error("Rate-limit storage unavailable");
    const result = await response.json() as { result?: string | null };
    return result.result === "OK";
  }
  const now = Date.now();
  const previous = intervalMemory.get(key) || 0;
  if (now - previous < seconds * 1000) return false;
  intervalMemory.set(key, now);
  return true;
}

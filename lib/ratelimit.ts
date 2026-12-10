// Enkel per-instans-begränsning. Byt till Upstash/Vercel KV vid mer trafik.
const hits = new Map<string, { n: number; t: number }>();
export function limited(req: Request, max = 20, windowMs = 60_000): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
  const now = Date.now(); const h = hits.get(ip);
  if (!h || now - h.t > windowMs) { hits.set(ip, { n: 1, t: now }); return false; }
  h.n++; return h.n > max;
}

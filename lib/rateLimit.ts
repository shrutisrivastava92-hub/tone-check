/**
 * A small in-memory rate limit per IP. On serverless hosts each instance has
 * its own memory, so this is a speed bump, not a wall. Pair it with a monthly
 * spend cap on the Anthropic API key.
 */
const WINDOW_MS = 60 * 60 * 1000; // 1 hour
const MAX_PER_WINDOW = 20;
const hits = new Map<string, number[]>();

export function allow(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return true;
}

// Simple in-memory token bucket rate limiter per session
// In a real multi-node deployment, this would use Redis or similar.

type TokenBucket = {
  tokens: number;
  lastRefill: number;
};

const buckets = new Map<string, TokenBucket>();

const MAX_TOKENS = 10; // Max requests in burst
const REFILL_RATE = 1; // Tokens per second
const REFILL_INTERVAL_MS = 1000; // 1 second

export function checkRateLimit(sessionId: string): boolean {
  const now = Date.now();
  
  if (!buckets.has(sessionId)) {
    buckets.set(sessionId, { tokens: MAX_TOKENS - 1, lastRefill: now });
    return true;
  }

  const bucket = buckets.get(sessionId)!;
  
  // Refill tokens
  const timePassed = now - bucket.lastRefill;
  const tokensToAdd = Math.floor(timePassed / REFILL_INTERVAL_MS) * REFILL_RATE;
  
  if (tokensToAdd > 0) {
    bucket.tokens = Math.min(MAX_TOKENS, bucket.tokens + tokensToAdd);
    bucket.lastRefill = now;
  }

  // Check if we have enough tokens
  if (bucket.tokens >= 1) {
    bucket.tokens -= 1;
    return true;
  }

  return false;
}

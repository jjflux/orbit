/**
 * Minimal rate limiter with a swappable interface.
 *
 * The default export is an in-memory limiter. LIMITATION: its state lives in a
 * single process's memory, so it does NOT coordinate across multiple server
 * instances or serverless invocations — a determined client hitting different
 * instances could exceed the limit. That's acceptable for now. For
 * multi-instance correctness, implement `RateLimiter` against Redis/Upstash and
 * swap `scoreRateLimiter` below; nothing else needs to change.
 */

export interface RateLimitResult {
  allowed: boolean;
  /** Suggested wait before retrying (ms). 0 when allowed. */
  retryAfterMs: number;
}

export interface RateLimiter {
  limit(key: string): Promise<RateLimitResult>;
}

export interface InMemoryRateLimiterOptions {
  /** Sliding window length (ms). */
  windowMs: number;
  /** Max allowed hits within the window. */
  max: number;
  /** Minimum spacing between two consecutive hits (ms). */
  minGapMs: number;
}

export class InMemoryRateLimiter implements RateLimiter {
  private store = new Map<string, number[]>();
  private lastSweep = 0;
  private readonly opts: InMemoryRateLimiterOptions;

  constructor(opts: InMemoryRateLimiterOptions) {
    this.opts = opts;
  }

  async limit(key: string): Promise<RateLimitResult> {
    const now = Date.now();
    this.maybeSweep(now);

    const hits = (this.store.get(key) ?? []).filter(
      (t) => now - t < this.opts.windowMs
    );

    // Minimum gap between consecutive submissions.
    if (hits.length > 0) {
      const gap = now - hits[hits.length - 1];
      if (gap < this.opts.minGapMs) {
        this.store.set(key, hits);
        return { allowed: false, retryAfterMs: this.opts.minGapMs - gap };
      }
    }

    // Max submissions per window.
    if (hits.length >= this.opts.max) {
      this.store.set(key, hits);
      return {
        allowed: false,
        retryAfterMs: this.opts.windowMs - (now - hits[0]),
      };
    }

    hits.push(now);
    this.store.set(key, hits);
    return { allowed: true, retryAfterMs: 0 };
  }

  /** Periodically drop keys with no recent hits so the map can't grow forever. */
  private maybeSweep(now: number) {
    if (now - this.lastSweep < this.opts.windowMs) return;
    this.lastSweep = now;
    for (const [k, hits] of this.store) {
      if (!hits.some((t) => now - t < this.opts.windowMs)) {
        this.store.delete(k);
      }
    }
  }
}

/**
 * Score-submission limiter: ~5 per minute, with a 1.5s minimum gap. A real run
 * always lasts longer than that, so this never blocks legitimate play but stops
 * scripted spamming of fake scores.
 */
export const scoreRateLimiter: RateLimiter = new InMemoryRateLimiter({
  windowMs: 60_000,
  max: 5,
  minGapMs: 1_500,
});

/**
 * Rate Limiter
 *
 * In-memory sliding window rate limiter.
 * For production with multiple instances, replace the Map store
 * with Redis (INCR + EXPIRE) by setting REDIS_URL.
 *
 * Usage:
 *   const limiter = createRateLimiter({ windowMs: 60000, max: 10 });
 *   const result = limiter.check(identifier);
 *   if (!result.allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
 */

interface RateLimitOptions {
    /** Window duration in milliseconds */
    windowMs: number;
    /** Maximum requests per window */
    max: number;
}

interface RateLimitResult {
    allowed: boolean;
    remaining: number;
    resetAt: number;
}

interface TokenBucket {
    count: number;
    resetAt: number;
}

export function createRateLimiter(options: RateLimitOptions) {
    const store = new Map<string, TokenBucket>();

    // Cleanup expired entries every 60s
    const interval = setInterval(() => {
        const now = Date.now();
        for (const [key, bucket] of store) {
            if (bucket.resetAt <= now) store.delete(key);
        }
    }, 60_000);

    // Prevent the interval from keeping the process alive
    if (typeof interval === "object" && "unref" in interval) {
        interval.unref();
    }

    return {
        check(identifier: string): RateLimitResult {
            const now = Date.now();
            const bucket = store.get(identifier);

            if (!bucket || bucket.resetAt <= now) {
                // Start new window
                store.set(identifier, { count: 1, resetAt: now + options.windowMs });
                return { allowed: true, remaining: options.max - 1, resetAt: now + options.windowMs };
            }

            bucket.count++;
            const allowed = bucket.count <= options.max;
            return {
                allowed,
                remaining: Math.max(0, options.max - bucket.count),
                resetAt: bucket.resetAt,
            };
        },

        /** Set rate limit headers on response */
        headers(result: RateLimitResult): Record<string, string> {
            return {
                "X-RateLimit-Limit": String(options.max),
                "X-RateLimit-Remaining": String(result.remaining),
                "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
            };
        },
    };
}

// ============================================================
// Pre-configured limiters for different route types
// ============================================================

/** General API: 100 requests per minute */
export const apiLimiter = createRateLimiter({ windowMs: 60_000, max: 100 });

/** Auth endpoints (OTP, login): 5 requests per minute */
export const authLimiter = createRateLimiter({ windowMs: 60_000, max: 5 });

/** Write operations (create listing, order): 20 per minute */
export const writeLimiter = createRateLimiter({ windowMs: 60_000, max: 20 });

/** Upload: 10 per minute */
export const uploadLimiter = createRateLimiter({ windowMs: 60_000, max: 10 });

/** Webhooks: 200 per minute (high throughput) */
export const webhookLimiter = createRateLimiter({ windowMs: 60_000, max: 200 });

// ============================================================
// Helper to get client IP from Next.js request
// ============================================================

export function getClientIp(req: Request): string {
    const forwarded = req.headers.get("x-forwarded-for");
    if (forwarded) return forwarded.split(",")[0].trim();
    const real = req.headers.get("x-real-ip");
    if (real) return real;
    return "unknown";
}

// ============================================================
// Convenience: check rate limit & return 429 if exceeded
// ============================================================

import { NextResponse } from "next/server";

export function checkRateLimit(
    req: Request,
    limiter: ReturnType<typeof createRateLimiter> = apiLimiter
): NextResponse | null {
    const ip = getClientIp(req);
    const result = limiter.check(ip);

    if (!result.allowed) {
        return NextResponse.json(
            { error: "Too many requests. Please try again later." },
            {
                status: 429,
                headers: {
                    ...limiter.headers(result),
                    "Retry-After": String(Math.ceil((result.resetAt - Date.now()) / 1000)),
                },
            }
        );
    }

    return null;
}

/**
 * Rate Limiter — Upstash Redis
 *
 * Production-ready, distributed rate limiting using Upstash Redis.
 * Falls back to a permissive no-op if UPSTASH env vars are missing (dev mode).
 */

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { NextResponse } from "next/server";

// ============================================================
// Redis client (singleton)
// ============================================================

const redis =
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
        ? new Redis({
              url: process.env.UPSTASH_REDIS_REST_URL,
              token: process.env.UPSTASH_REDIS_REST_TOKEN,
          })
        : null;

// ============================================================
// Limiter factory
// ============================================================

function createLimiter(prefix: string, requests: number, window: string) {
    if (!redis) return null;
    return new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(requests, window as Parameters<typeof Ratelimit.slidingWindow>[1]),
        prefix: `rl:${prefix}`,
        analytics: true,
    });
}

// ============================================================
// Pre-configured limiters
// ============================================================

/** General API: 100 requests per minute */
export const apiLimiter = createLimiter("api", 100, "60 s");

/** Auth endpoints (OTP, login): 5 requests per minute */
export const authLimiter = createLimiter("auth", 5, "60 s");

/** Write operations (create listing, order): 20 per minute */
export const writeLimiter = createLimiter("write", 20, "60 s");

/** Upload: 10 per minute */
export const uploadLimiter = createLimiter("upload", 10, "60 s");

/** Webhooks: 200 per minute (high throughput) */
export const webhookLimiter = createLimiter("webhook", 200, "60 s");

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

export async function checkRateLimit(
    req: Request,
    limiter: ReturnType<typeof createLimiter> = apiLimiter
): Promise<NextResponse | null> {
    // No Redis configured — allow all requests (dev mode)
    if (!limiter) return null;

    const ip = getClientIp(req);
    const { success, limit, remaining, reset } = await limiter.limit(ip);

    if (!success) {
        return NextResponse.json(
            { error: "Too many requests. Please try again later." },
            {
                status: 429,
                headers: {
                    "X-RateLimit-Limit": String(limit),
                    "X-RateLimit-Remaining": String(remaining),
                    "X-RateLimit-Reset": String(Math.ceil(reset / 1000)),
                    "Retry-After": String(Math.ceil((reset - Date.now()) / 1000)),
                },
            }
        );
    }

    return null;
}

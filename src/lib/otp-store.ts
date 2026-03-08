/**
 * OTP Store — Shared between send-otp & verify-otp routes
 *
 * In-memory Map for development.
 * In production, replace with Redis (SETEX with TTL).
 */

interface OtpEntry {
    otp: string;
    expiresAt: number;
}

const OTP_STORE = new Map<string, OtpEntry>();

/**
 * Store an OTP for a phone number
 * @param phone - Phone number (without +91 prefix)
 * @param otp - 6-digit OTP string
 * @param ttlMs - Time to live in ms (default 5 minutes)
 */
export function storeOtp(phone: string, otp: string, ttlMs: number = 5 * 60 * 1000): void {
    OTP_STORE.set(phone, { otp, expiresAt: Date.now() + ttlMs });
}

/**
 * Verify an OTP and consume it (delete after successful verification)
 * @returns `true` if valid, `"expired"` if expired, `false` if wrong/missing
 */
export function verifyOtp(phone: string, otp: string): true | "expired" | false {
    const stored = OTP_STORE.get(phone);
    if (!stored) return false;

    if (stored.expiresAt < Date.now()) {
        OTP_STORE.delete(phone);
        return "expired";
    }

    if (stored.otp !== otp) return false;

    // Consume the OTP
    OTP_STORE.delete(phone);
    return true;
}

/**
 * Check if an OTP was recently sent (for rate limiting within the store)
 * @param phone - Phone number
 * @param cooldownMs - Minimum time between sends (default 30s)
 * @returns true if a send happened recently (should throttle)
 */
export function isRecentlySent(phone: string, cooldownMs: number = 30_000): boolean {
    const stored = OTP_STORE.get(phone);
    if (!stored) return false;
    // If the remaining TTL is more than (totalTTL - cooldown), it was sent recently
    const totalTtl = 5 * 60 * 1000;
    return stored.expiresAt > Date.now() + totalTtl - cooldownMs;
}

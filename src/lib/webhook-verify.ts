/**
 * Webhook Signature Verification
 *
 * Verifies incoming webhook payloads from:
 * - Razorpay: HMAC-SHA256 with x-razorpay-signature header
 * - Shiprocket: IP-based allowlist (Shiprocket doesn't sign webhooks)
 */

import crypto from "crypto";

// ============================================================
// Razorpay Webhook Verification
// ============================================================

export function verifyRazorpayWebhook(
    body: string,
    signature: string
): boolean {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!secret) {
        // In development, skip verification
        if (process.env.NODE_ENV !== "production") {
            console.log("⚠️  [DEV] Razorpay webhook signature verification skipped");
            return true;
        }
        console.error("RAZORPAY_WEBHOOK_SECRET not set");
        return false;
    }

    try {
        const expectedSignature = crypto
            .createHmac("sha256", secret)
            .update(body)
            .digest("hex");

        return crypto.timingSafeEqual(
            Buffer.from(signature, "hex"),
            Buffer.from(expectedSignature, "hex")
        );
    } catch {
        return false;
    }
}

// ============================================================
// Shiprocket Webhook Verification
// ============================================================

// Shiprocket webhook IPs (as documented)
const SHIPROCKET_ALLOWED_IPS = new Set([
    // Shiprocket production IPs — update these from Shiprocket docs
    "13.126.159.42",
    "13.235.224.224",
    "3.7.67.113",
]);

export function verifyShiprocketWebhook(
    clientIp: string,
    token?: string
): boolean {
    if (process.env.NODE_ENV !== "production") {
        console.log("⚠️  [DEV] Shiprocket webhook verification skipped");
        return true;
    }

    // Method 1: IP allowlist
    if (SHIPROCKET_ALLOWED_IPS.has(clientIp)) return true;

    // Method 2: Custom token header (configured in Shiprocket dashboard)
    const expectedToken = process.env.SHIPROCKET_WEBHOOK_TOKEN;
    if (expectedToken && token === expectedToken) return true;

    console.warn(`Shiprocket webhook rejected from IP: ${clientIp}`);
    return false;
}

// ============================================================
// Generic HMAC Verification Helper
// ============================================================

export function verifyHmacSignature(
    payload: string,
    signature: string,
    secret: string,
    algorithm: string = "sha256"
): boolean {
    try {
        const expected = crypto
            .createHmac(algorithm, secret)
            .update(payload)
            .digest("hex");

        return crypto.timingSafeEqual(
            Buffer.from(signature, "hex"),
            Buffer.from(expected, "hex")
        );
    } catch {
        return false;
    }
}

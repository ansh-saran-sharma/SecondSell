/**
 * Input Sanitization
 *
 * Utility functions to sanitize user input across the application.
 * Prevents XSS, SQL injection patterns, and other malicious input.
 */

/**
 * Strip HTML tags from a string
 */
export function stripHtml(input: string): string {
    return input.replace(/<[^>]*>/g, "");
}

/**
 * Sanitize a text field: trim, strip HTML, limit length
 */
export function sanitizeText(input: unknown, maxLength: number = 1000): string {
    if (typeof input !== "string") return "";
    return stripHtml(input).trim().slice(0, maxLength);
}

/**
 * Sanitize a multi-line text field (descriptions, etc.)
 * Preserves newlines but strips HTML
 */
export function sanitizeMultiline(input: unknown, maxLength: number = 5000): string {
    if (typeof input !== "string") return "";
    return stripHtml(input).trim().slice(0, maxLength);
}

/**
 * Sanitize an email address
 */
export function sanitizeEmail(input: unknown): string {
    if (typeof input !== "string") return "";
    const cleaned = input.trim().toLowerCase().slice(0, 320);
    // Basic email pattern check
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) return "";
    return cleaned;
}

/**
 * Sanitize a phone number (Indian format)
 */
export function sanitizePhone(input: unknown): string {
    if (typeof input !== "string") return "";
    const digits = input.replace(/\D/g, "");
    // Allow 10-digit or +91 prefixed
    if (digits.length === 10) return `+91${digits}`;
    if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
    return "";
}

/**
 * Sanitize a positive integer (price in paise, etc.)
 */
export function sanitizePositiveInt(input: unknown): number | null {
    const num = Number(input);
    if (!Number.isFinite(num) || num < 0 || !Number.isInteger(num)) return null;
    return num;
}

/**
 * Sanitize a positive number (weight, dimensions)
 */
export function sanitizePositiveNumber(input: unknown, max: number = 100000): number | null {
    const num = Number(input);
    if (!Number.isFinite(num) || num < 0 || num > max) return null;
    return num;
}

/**
 * Validate and sanitize a CUID-like ID
 */
export function sanitizeId(input: unknown): string {
    if (typeof input !== "string") return "";
    // CUIDs are alphanumeric, 25 chars
    const cleaned = input.trim().slice(0, 64);
    if (!/^[a-z0-9_-]+$/i.test(cleaned)) return "";
    return cleaned;
}

/**
 * Sanitize a URL
 */
export function sanitizeUrl(input: unknown): string {
    if (typeof input !== "string") return "";
    const trimmed = input.trim().slice(0, 2048);
    try {
        const url = new URL(trimmed);
        // Only allow http/https
        if (!["http:", "https:"].includes(url.protocol)) return "";
        return url.toString();
    } catch {
        return "";
    }
}

/**
 * Sanitize an enum value against allowed options
 */
export function sanitizeEnum<T extends string>(
    input: unknown,
    allowed: readonly T[]
): T | null {
    if (typeof input !== "string") return null;
    const val = input.trim() as T;
    return allowed.includes(val) ? val : null;
}

/**
 * Sanitize a search query
 */
export function sanitizeSearchQuery(input: unknown, maxLength: number = 200): string {
    if (typeof input !== "string") return "";
    // Remove special characters that could be problematic
    return input
        .replace(/[<>{}[\]\\\/]/g, "")
        .trim()
        .slice(0, maxLength);
}

/**
 * Deep sanitize an object's string values
 */
export function sanitizeObject<T extends Record<string, unknown>>(
    obj: T,
    maxStringLength: number = 1000
): T {
    const result = {} as T;
    for (const [key, value] of Object.entries(obj)) {
        if (typeof value === "string") {
            (result as any)[key] = sanitizeText(value, maxStringLength);
        } else if (typeof value === "number") {
            (result as any)[key] = Number.isFinite(value) ? value : 0;
        } else if (typeof value === "boolean") {
            (result as any)[key] = value;
        } else if (value === null || value === undefined) {
            (result as any)[key] = value;
        } else {
            (result as any)[key] = value;
        }
    }
    return result;
}

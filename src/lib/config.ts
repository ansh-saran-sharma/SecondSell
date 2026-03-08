/**
 * Site Configuration Helper
 *
 * DB-backed config with in-memory caching (60s TTL).
 * Falls back to provided defaults if DB is unavailable.
 *
 * Usage:
 *   const rate = await getConfig("seller_commission_rate", 0.05);
 */

import { prisma } from "@/lib/prisma";

// ============================================================
// In-memory cache with TTL
// ============================================================

const CACHE_TTL_MS = 60_000; // 60 seconds

interface CacheEntry {
    value: string;
    expiresAt: number;
}

const cache = new Map<string, CacheEntry>();
let fullCacheExpiry = 0;
let fullCacheData: Record<string, any> | null = null;

// ============================================================
// Default config values (used as fallbacks + for seeding)
// ============================================================

export const CONFIG_DEFAULTS: Record<string, { value: any; label: string; group: string; type: string }> = {
    // Commission & Fees
    seller_commission_rate:   { value: 0.05,     label: "Seller Commission Rate",       group: "commission", type: "number" },
    buyer_commission_rate:    { value: 0,         label: "Buyer Commission Rate",        group: "commission", type: "number" },
    gst_rate:                 { value: 0.18,      label: "GST Rate on Commission",       group: "commission", type: "number" },
    partial_refund_percentage:{ value: 0.5,       label: "Default Partial Refund %",     group: "commission", type: "number" },
    refund_speed:             { value: "normal",  label: "Razorpay Refund Speed",        group: "commission", type: "string" },

    // Shipping / Package
    package_default_weight:   { value: 0.5,   label: "Default Package Weight (kg)",    group: "shipping", type: "number" },
    package_default_length:   { value: 20,    label: "Default Package Length (cm)",     group: "shipping", type: "number" },
    package_default_width:    { value: 15,    label: "Default Package Width (cm)",      group: "shipping", type: "number" },
    package_default_height:   { value: 10,    label: "Default Package Height (cm)",     group: "shipping", type: "number" },
    package_max_weight:       { value: 500,   label: "Max Package Weight (kg)",         group: "shipping", type: "number" },
    package_max_dimension:    { value: 300,   label: "Max Package Dimension (cm)",      group: "shipping", type: "number" },

    // Escrow & Timers
    escrow_auto_release_hours: { value: 48,    label: "Auto-Release Escrow After (hours)", group: "escrow", type: "number" },
    view_dedup_window_minutes: { value: 15,    label: "View Count Dedup Window (min)",     group: "escrow", type: "number" },

    // Listing Rules
    listing_min_price:        { value: 100,       label: "Minimum Price (paise)",        group: "listing", type: "number" },
    listing_max_price:        { value: 50000000,  label: "Maximum Price (paise)",         group: "listing", type: "number" },
    listing_title_min:        { value: 5,         label: "Title Min Length",              group: "listing", type: "number" },
    listing_title_max:        { value: 100,       label: "Title Max Length",              group: "listing", type: "number" },
    listing_desc_min:         { value: 20,        label: "Description Min Length",        group: "listing", type: "number" },
    listing_desc_max:         { value: 5000,      label: "Description Max Length",        group: "listing", type: "number" },

    // Image Upload
    image_max_file_size_mb:   { value: 10,        label: "Max Image File Size (MB)",     group: "image", type: "number" },
    image_max_files:          { value: 10,        label: "Max Images Per Listing",       group: "image", type: "number" },
    image_max_dimension_px:   { value: 2048,      label: "Max Image Dimension (px)",     group: "image", type: "number" },

    // Rate Limiting (Note: changes require server restart)
    rate_limit_api:           { value: 100,       label: "General API (req/min)",        group: "rate_limit", type: "number" },
    rate_limit_auth:          { value: 5,         label: "Auth Endpoints (req/min)",     group: "rate_limit", type: "number" },
    rate_limit_write:         { value: 20,        label: "Write Operations (req/min)",   group: "rate_limit", type: "number" },
    rate_limit_upload:        { value: 10,        label: "File Uploads (req/min)",       group: "rate_limit", type: "number" },
    rate_limit_webhook:       { value: 200,       label: "Webhooks (req/min)",           group: "rate_limit", type: "number" },
};

// ============================================================
// Read config
// ============================================================

/**
 * Get a single config value with fallback default.
 */
export async function getConfig<T>(key: string, fallback: T): Promise<T> {
    // Check cache first
    const cached = cache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
        return parseValue(cached.value, fallback) as T;
    }

    try {
        const row = await prisma.siteConfig.findUnique({ where: { key } });
        if (row) {
            cache.set(key, { value: row.value, expiresAt: Date.now() + CACHE_TTL_MS });
            return parseValue(row.value, fallback) as T;
        }
    } catch {
        // DB unavailable — use fallback
    }

    return fallback;
}

/**
 * Get all config as a flat key-value object (for settings page).
 */
export async function getAllConfig(): Promise<Record<string, any>> {
    // Check full cache
    if (fullCacheData && fullCacheExpiry > Date.now()) {
        return fullCacheData;
    }

    try {
        const rows = await prisma.siteConfig.findMany();
        const result: Record<string, any> = {};

        // Start with defaults
        for (const [key, def] of Object.entries(CONFIG_DEFAULTS)) {
            result[key] = def.value;
        }

        // Override with DB values
        for (const row of rows) {
            const def = CONFIG_DEFAULTS[row.key];
            result[row.key] = def ? parseValue(row.value, def.value) : row.value;
        }

        fullCacheData = result;
        fullCacheExpiry = Date.now() + CACHE_TTL_MS;
        return result;
    } catch {
        // Return defaults if DB is unavailable
        const result: Record<string, any> = {};
        for (const [key, def] of Object.entries(CONFIG_DEFAULTS)) {
            result[key] = def.value;
        }
        return result;
    }
}

/**
 * Get config grouped by group name (for settings UI).
 */
export async function getGroupedConfig(): Promise<Record<string, Array<{ key: string; value: any; label: string; type: string }>>> {
    const allValues = await getAllConfig();
    const groups: Record<string, Array<{ key: string; value: any; label: string; type: string }>> = {};

    for (const [key, def] of Object.entries(CONFIG_DEFAULTS)) {
        if (!groups[def.group]) groups[def.group] = [];
        groups[def.group].push({
            key,
            value: allValues[key] ?? def.value,
            label: def.label,
            type: def.type,
        });
    }

    return groups;
}

// ============================================================
// Write config
// ============================================================

/**
 * Set a single config value.
 */
export async function setConfig(key: string, value: any): Promise<void> {
    const def = CONFIG_DEFAULTS[key];
    if (!def) throw new Error(`Unknown config key: ${key}`);

    const serialized = JSON.stringify(value);

    await prisma.siteConfig.upsert({
        where: { key },
        create: {
            key,
            value: serialized,
            label: def.label,
            group: def.group,
            type: def.type,
        },
        update: { value: serialized },
    });

    // Bust cache
    cache.delete(key);
    fullCacheData = null;
}

/**
 * Set multiple config values at once.
 */
export async function setConfigBatch(updates: Array<{ key: string; value: any }>): Promise<void> {
    await prisma.$transaction(
        updates.map(({ key, value }) => {
            const def = CONFIG_DEFAULTS[key];
            if (!def) throw new Error(`Unknown config key: ${key}`);
            return prisma.siteConfig.upsert({
                where: { key },
                create: {
                    key,
                    value: JSON.stringify(value),
                    label: def.label,
                    group: def.group,
                    type: def.type,
                },
                update: { value: JSON.stringify(value) },
            });
        })
    );

    // Bust all caches
    cache.clear();
    fullCacheData = null;
}

// ============================================================
// Seed all defaults into DB (idempotent)
// ============================================================

export async function seedConfigDefaults(): Promise<number> {
    let seeded = 0;
    for (const [key, def] of Object.entries(CONFIG_DEFAULTS)) {
        await prisma.siteConfig.upsert({
            where: { key },
            create: {
                key,
                value: JSON.stringify(def.value),
                label: def.label,
                group: def.group,
                type: def.type,
            },
            update: {}, // Don't overwrite existing values
        });
        seeded++;
    }
    return seeded;
}

// ============================================================
// Helpers
// ============================================================

function parseValue(serialized: string, fallback: any): any {
    try {
        return JSON.parse(serialized);
    } catch {
        return fallback;
    }
}

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateListingSchema } from "@/validators/listing.schema";
import { checkRateLimit, writeLimiter } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/rate-limit";
import { sanitizeText, sanitizeMultiline } from "@/lib/sanitize";
import { getConfig } from "@/lib/config";

// ============================================================
// View count deduplication — 15-minute window per IP+listing
// ============================================================
// View count deduplication — configurable window per IP+listing
const DEFAULT_VIEW_WINDOW_MS = 15 * 60 * 1000; // 15 minutes fallback
const viewedRecently = new Map<string, number>(); // key: "listingId:ip", value: timestamp

// Cleanup expired entries every 5 minutes
const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, ts] of viewedRecently) {
        if (now - ts > DEFAULT_VIEW_WINDOW_MS) viewedRecently.delete(key);
    }
}, 5 * 60 * 1000);
if (typeof cleanupInterval === "object" && "unref" in cleanupInterval) {
    cleanupInterval.unref();
}

// ============================================================
// GET /api/listings/[id] — Get single listing
// ============================================================
export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        const listing = await prisma.listing.findFirst({
            where: { id, deletedAt: null },
            include: {
                category: true,
                subcategory: true,
                images: { orderBy: { position: "asc" } },
                seller: {
                    select: {
                        id: true,
                        email: true,
                        image: true,
                        phoneVerified: true,
                        createdAt: true,
                        profile: {
                            select: { displayName: true, city: true, state: true, avatarUrl: true, bio: true },
                        },
                    },
                },
            },
        });

        if (!listing) {
            return NextResponse.json({ error: "Listing not found" }, { status: 404 });
        }

        // Deduplicated view count increment
        const viewWindowMinutes = await getConfig("view_dedup_window_minutes", 15);
        const viewWindowMs = viewWindowMinutes * 60 * 1000;
        const ip = getClientIp(req);
        const dedupeKey = `${id}:${ip}`;
        const lastViewed = viewedRecently.get(dedupeKey);
        if (!lastViewed || Date.now() - lastViewed > viewWindowMs) {
            viewedRecently.set(dedupeKey, Date.now());
            prisma.listing.update({
                where: { id },
                data: { viewsCount: { increment: 1 } },
            }).catch(() => { });
        }

        return NextResponse.json(listing);
    } catch (error) {
        console.error("Get listing error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

// ============================================================
// PATCH /api/listings/[id] — Update listing
// ============================================================
export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        // Rate limit write operations
        const rateLimited = await checkRateLimit(req, writeLimiter);
        if (rateLimited) return rateLimited;

        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { id } = await params;

        // Verify ownership
        const existing = await prisma.listing.findFirst({
            where: { id, deletedAt: null },
        });

        if (!existing) {
            return NextResponse.json({ error: "Listing not found" }, { status: 404 });
        }

        if (existing.sellerId !== session.user.id && session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const body = await req.json();
        const parsed = updateListingSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json(
                { error: "Validation failed", details: parsed.error.flatten() },
                { status: 400 }
            );
        }

        // Allowlist: only these fields can be updated via generic PATCH
        const UPDATABLE_FIELDS = [
            "title", "description", "categoryId", "subcategoryId",
            "condition", "price", "city", "state", "pincode",
        ] as const;

        const data: Record<string, any> = {};
        for (const field of UPDATABLE_FIELDS) {
            const value = (parsed.data as Record<string, unknown>)[field];
            if (value !== undefined) {
                // Sanitize text fields
                if (field === "title") {
                    data[field] = sanitizeText(value as string, 100);
                } else if (field === "description") {
                    data[field] = sanitizeMultiline(value as string, 5000);
                } else {
                    data[field] = value === "" ? null : value;
                }
            }
        }

        const updated = await prisma.listing.update({
            where: { id },
            data,
            include: {
                category: true,
                subcategory: true,
                images: { orderBy: { position: "asc" } },
            },
        });

        return NextResponse.json(updated);
    } catch (error) {
        console.error("Update listing error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

// ============================================================
// DELETE /api/listings/[id] — Soft-delete listing
// ============================================================
export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { id } = await params;

        const existing = await prisma.listing.findFirst({
            where: { id, deletedAt: null },
        });

        if (!existing) {
            return NextResponse.json({ error: "Listing not found" }, { status: 404 });
        }

        if (existing.sellerId !== session.user.id && session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        await prisma.listing.update({
            where: { id },
            data: {
                deletedAt: new Date(),
                status: "REMOVED",
            },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Delete listing error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

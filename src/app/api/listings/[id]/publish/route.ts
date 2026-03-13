import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, writeLimiter } from "@/lib/rate-limit";

// POST /api/listings/[id]/publish — Transition listing from DRAFT to ACTIVE
export async function POST(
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

        const listing = await prisma.listing.findFirst({
            where: { id, deletedAt: null },
            include: { images: true },
        });

        if (!listing) {
            return NextResponse.json({ error: "Listing not found" }, { status: 404 });
        }

        if (listing.sellerId !== session.user.id) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        if (listing.status !== "DRAFT") {
            return NextResponse.json(
                { error: `Listing must be in DRAFT status to publish. Current: ${listing.status}` },
                { status: 400 }
            );
        }

        // Require at least one image before publishing
        if (listing.images.length === 0) {
            return NextResponse.json(
                { error: "At least one image is required to publish a listing" },
                { status: 400 }
            );
        }

        const updated = await prisma.listing.update({
            where: { id },
            data: { status: "ACTIVE" },
        });

        return NextResponse.json({ success: true, status: updated.status });
    } catch (error) {
        console.error("Publish listing error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

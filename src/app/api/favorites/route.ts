import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, writeLimiter } from "@/lib/rate-limit";

// GET /api/favorites — list user's saved listings
export async function GET() {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const favorites = await prisma.favorite.findMany({
            where: { userId: session.user.id },
            orderBy: { createdAt: "desc" },
            include: {
                listing: {
                    include: {
                        category: { select: { name: true, slug: true } },
                        images: { orderBy: { position: "asc" }, take: 1 },
                        seller: {
                            select: {
                                id: true,
                                image: true,
                                profile: { select: { displayName: true, city: true } },
                            },
                        },
                    },
                },
            },
        });

        // Filter out deleted/removed listings
        const activeFavorites = favorites.filter(
            (f) => f.listing.status === "ACTIVE" && !f.listing.deletedAt
        );

        return NextResponse.json({
            favorites: activeFavorites.map((f) => ({
                favoriteId: f.id,
                savedAt: f.createdAt,
                ...f.listing,
            })),
        });
    } catch (error) {
        console.error("Favorites list error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

// POST /api/favorites — add listing to favorites
export async function POST(req: NextRequest) {
    try {
        // Rate limit write operations
        const rateLimited = await checkRateLimit(req, writeLimiter);
        if (rateLimited) return rateLimited;

        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { listingId } = await req.json();
        if (!listingId) {
            return NextResponse.json({ error: "listingId is required" }, { status: 400 });
        }

        // Verify listing exists and is active
        const listing = await prisma.listing.findUnique({ where: { id: listingId } });
        if (!listing || listing.status !== "ACTIVE" || listing.deletedAt) {
            return NextResponse.json({ error: "Listing not found" }, { status: 404 });
        }

        // Don't let users favorite their own listings
        if (listing.sellerId === session.user.id) {
            return NextResponse.json({ error: "Cannot favorite your own listing" }, { status: 400 });
        }

        // Upsert to handle duplicate gracefully
        const favorite = await prisma.favorite.upsert({
            where: {
                userId_listingId: {
                    userId: session.user.id,
                    listingId,
                },
            },
            create: { userId: session.user.id, listingId },
            update: {},
        });

        return NextResponse.json({ favorited: true, id: favorite.id }, { status: 201 });
    } catch (error) {
        console.error("Add favorite error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

// DELETE /api/favorites — remove from favorites
export async function DELETE(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { listingId } = await req.json();
        if (!listingId) {
            return NextResponse.json({ error: "listingId is required" }, { status: 400 });
        }

        await prisma.favorite.deleteMany({
            where: { userId: session.user.id, listingId },
        });

        return NextResponse.json({ favorited: false });
    } catch (error) {
        console.error("Remove favorite error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

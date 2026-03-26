import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/sellers/[id] — Public seller profile + active listings
export async function GET(
    _req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        const user = await prisma.user.findUnique({
            where: { id },
            select: {
                id: true,
                emailVerified: true,
                phoneVerified: true,
                createdAt: true,
                deletedAt: true,
                bannedAt: true,
                profile: {
                    select: {
                        displayName: true,
                        avatarUrl: true,
                        bio: true,
                        city: true,
                        state: true,
                    },
                },
            },
        });

        if (!user || user.deletedAt || user.bannedAt) {
            return NextResponse.json({ error: "Seller not found" }, { status: 404 });
        }

        // Parallel queries for stats + listings
        const [totalListings, activeListings, soldCount, reviewStats] = await Promise.all([
            // Total listings ever created by this seller
            prisma.listing.count({
                where: { sellerId: id, deletedAt: null },
            }),

            // Active listings with cover image
            prisma.listing.findMany({
                where: { sellerId: id, status: "ACTIVE", deletedAt: null },
                orderBy: { createdAt: "desc" },
                select: {
                    id: true,
                    title: true,
                    price: true,
                    condition: true,
                    city: true,
                    images: {
                        orderBy: { position: "asc" },
                        take: 1,
                        select: { url: true },
                    },
                },
            }),

            // Count of completed sales
            prisma.order.count({
                where: { sellerId: id, status: "ESCROW_RELEASED" },
            }),

            // Average rating + count from reviews
            prisma.review.aggregate({
                where: { userId: id },
                _avg: { rating: true },
                _count: { rating: true },
            }),
        ]);

        const conditionLabels: Record<string, string> = {
            LIKE_NEW: "Like New",
            GOOD: "Good",
            FAIR: "Fair",
            POOR: "Poor",
        };

        return NextResponse.json({
            seller: {
                id: user.id,
                displayName: user.profile?.displayName || "SecondSell User",
                avatarUrl: user.profile?.avatarUrl || null,
                bio: user.profile?.bio || null,
                city: user.profile?.city || null,
                state: user.profile?.state || null,
                emailVerified: !!user.emailVerified,
                phoneVerified: user.phoneVerified,
                memberSince: user.createdAt,
                totalListings,
                totalSold: soldCount,
                rating: reviewStats._avg.rating ? parseFloat(reviewStats._avg.rating.toFixed(1)) : 0,
                reviewCount: reviewStats._count.rating,
            },
            listings: activeListings.map((l) => ({
                id: l.id,
                title: l.title,
                price: l.price,
                condition: conditionLabels[l.condition] || l.condition,
                city: l.city,
                image: l.images[0]?.url || null,
            })),
        });
    } catch (error) {
        console.error("Seller profile error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

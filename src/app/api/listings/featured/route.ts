import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/listings/featured — promoted + most-viewed listings for homepage
export async function GET(req: NextRequest) {
    try {
        const limit = Number(req.nextUrl.searchParams.get("limit")) || 8;

        // 1. Fetch active promoted listings first
        const promoted = await prisma.listing.findMany({
            where: {
                status: "ACTIVE",
                deletedAt: null,
                isPromoted: true,
                promotedUntil: { gt: new Date() },
            },
            orderBy: { promotedRankBoost: "desc" },
            take: limit,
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
                _count: { select: { favorites: true } },
            },
        });

        // 2. Fill remaining slots with most-viewed listings
        const promotedIds = promoted.map((p) => p.id);
        const remaining = limit - promoted.length;

        const popular = remaining > 0
            ? await prisma.listing.findMany({
                where: {
                    status: "ACTIVE",
                    deletedAt: null,
                    id: { notIn: promotedIds },
                },
                orderBy: { viewsCount: "desc" },
                take: remaining,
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
                    _count: { select: { favorites: true } },
                },
            })
            : [];

        // 3. Merge — promoted first, then popular
        const featured = [
            ...promoted.map((l) => ({ ...l, isPromoted: true })),
            ...popular.map((l) => ({ ...l, isPromoted: false })),
        ];

        return NextResponse.json({ listings: featured });
    } catch (error) {
        console.error("Featured listings error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

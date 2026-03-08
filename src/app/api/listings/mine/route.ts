import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/listings/mine — Get current user's listings (all statuses)
export async function GET() {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const listings = await prisma.listing.findMany({
            where: {
                sellerId: session.user.id,
                deletedAt: null,
            },
            orderBy: { createdAt: "desc" },
            include: {
                category: { select: { name: true } },
                images: { orderBy: { position: "asc" }, take: 1 },
            },
        });

        return NextResponse.json({ listings });
    } catch (error) {
        console.error("My listings error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

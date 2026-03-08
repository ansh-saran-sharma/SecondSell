import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/admin/listings — List all listings with moderation data
export async function GET(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id || session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Admin access required" }, { status: 403 });
        }

        const status = req.nextUrl.searchParams.get("status") || "";
        const search = req.nextUrl.searchParams.get("search") || "";
        const page = Math.max(1, Number(req.nextUrl.searchParams.get("page")) || 1);
        const limit = 20;

        const where: any = {};
        if (status) where.status = status;
        if (search) {
            where.OR = [
                { title: { contains: search, mode: "insensitive" } },
                { seller: { email: { contains: search, mode: "insensitive" } } },
            ];
        }

        const [listings, total] = await Promise.all([
            prisma.listing.findMany({
                where,
                select: {
                    id: true, title: true, price: true, status: true, viewsCount: true,
                    city: true, createdAt: true, isPromoted: true,
                    images: { orderBy: { position: "asc" }, take: 1 },
                    category: { select: { name: true } },
                    seller: { select: { id: true, email: true, profile: { select: { displayName: true } } } },
                },
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.listing.count({ where }),
        ]);

        return NextResponse.json({ listings, total, page, totalPages: Math.ceil(total / limit) });
    } catch (error) {
        console.error("Admin listings error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

// PATCH /api/admin/listings — Moderate listing (remove/approve)
export async function PATCH(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id || session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Admin access required" }, { status: 403 });
        }

        const { listingId, action } = await req.json();
        if (!listingId || !["remove", "approve"].includes(action)) {
            return NextResponse.json({ error: "listingId and action (remove/approve) required" }, { status: 400 });
        }

        const newStatus = action === "remove" ? "REMOVED" : "ACTIVE";
        await prisma.listing.update({
            where: { id: listingId },
            data: { status: newStatus },
        });

        await prisma.adminAuditLog.create({
            data: {
                adminId: session.user.id,
                action: `${action}_listing`,
                entityType: "listing",
                entityId: listingId,
                details: { action, newStatus },
            },
        });

        return NextResponse.json({ success: true, status: newStatus });
    } catch (error) {
        console.error("Admin listing moderation error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

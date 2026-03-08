import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/admin/orders — List all orders for lifecycle view
export async function GET(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id || session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Admin access required" }, { status: 403 });
        }

        const status = req.nextUrl.searchParams.get("status") || "";
        const page = Math.max(1, Number(req.nextUrl.searchParams.get("page")) || 1);
        const limit = 20;

        const where: any = {};
        if (status) where.status = status;

        const [orders, total] = await Promise.all([
            prisma.order.findMany({
                where,
                select: {
                    id: true, status: true, totalAmount: true, sellerPayout: true,
                    createdAt: true, updatedAt: true,
                    listing: {
                        select: { title: true, images: { take: 1, orderBy: { position: "asc" } } },
                    },
                    buyer: { select: { email: true, profile: { select: { displayName: true } } } },
                    seller: { select: { email: true, profile: { select: { displayName: true } } } },
                    shipment: { select: { trackingStatus: true, courierName: true, awbCode: true } },
                    dispute: { select: { id: true, status: true, reason: true } },
                },
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.order.count({ where }),
        ]);

        return NextResponse.json({ orders, total, page, totalPages: Math.ceil(total / limit) });
    } catch (error) {
        console.error("Admin orders error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

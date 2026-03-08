import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/orders/[id] — Get order details
export async function GET(
    _req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { id } = await params;

        const order = await prisma.order.findUnique({
            where: { id },
            include: {
                listing: {
                    include: {
                        category: { select: { name: true, slug: true } },
                        images: { orderBy: { position: "asc" } },
                    },
                },
                buyer: {
                    select: {
                        id: true,
                        email: true,
                        image: true,
                        phoneVerified: true,
                        profile: { select: { displayName: true, city: true, state: true } },
                    },
                },
                seller: {
                    select: {
                        id: true,
                        email: true,
                        image: true,
                        phoneVerified: true,
                        profile: { select: { displayName: true, city: true, state: true } },
                    },
                },
                payment: true,
                shipment: true,
                statusHistory: { orderBy: { createdAt: "desc" } },
            },
        });

        if (!order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        // Only buyer, seller, or admin can view
        if (
            order.buyerId !== session.user.id &&
            order.sellerId !== session.user.id &&
            session.user.role !== "ADMIN"
        ) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        return NextResponse.json(order);
    } catch (error) {
        console.error("Get order error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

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

// PATCH /api/admin/orders — Admin manual escrow release
export async function PATCH(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id || session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Admin access required" }, { status: 403 });
        }

        const body = await req.json();
        const { orderId, action } = body;

        if (!orderId || action !== "release_escrow") {
            return NextResponse.json({ error: "Invalid request" }, { status: 400 });
        }

        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: { payout: true },
        });

        if (!order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        // Only allow release for orders that are awaiting buyer confirmation
        const releasableStatuses = ["DELIVERED", "BUYER_CONFIRMED", "PAID_PENDING_SHIPMENT"];
        if (!releasableStatuses.includes(order.status)) {
            return NextResponse.json(
                { error: `Cannot release escrow for order in ${order.status} status. Allowed: ${releasableStatuses.join(", ")}` },
                { status: 400 }
            );
        }

        if (order.payout) {
            return NextResponse.json({ error: "Payout already exists for this order" }, { status: 400 });
        }

        // Atomic escrow release
        await prisma.$transaction(async (tx) => {
            // 1. Update order status
            await tx.order.update({
                where: { id: orderId },
                data: { status: "ESCROW_RELEASED" },
            });

            // 2. Record status history
            await tx.orderStatusHistory.create({
                data: {
                    orderId,
                    status: "ESCROW_RELEASED",
                    changedBy: session.user.id,
                    notes: "Admin manually released escrow",
                },
            });

            // 3. Mark listing as SOLD
            await tx.listing.update({
                where: { id: order.listingId },
                data: { status: "SOLD" },
            });

            // 4. Create payout record
            await tx.payout.create({
                data: {
                    orderId,
                    sellerId: order.sellerId,
                    amount: order.sellerPayout,
                    status: "PROCESSING",
                },
            });

            // 5. Audit log
            await tx.adminAuditLog.create({
                data: {
                    adminId: session.user.id,
                    action: "release_escrow",
                    entityType: "order",
                    entityId: orderId,
                    details: {
                        previousStatus: order.status,
                        sellerPayout: order.sellerPayout,
                        sellerId: order.sellerId,
                    },
                },
            });
        });

        return NextResponse.json({ message: "Escrow released successfully" });
    } catch (error) {
        console.error("Admin release escrow error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

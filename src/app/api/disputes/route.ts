import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notifyDisputeOpened } from "@/lib/notifications";
import { initiateRazorpayRefund } from "@/lib/razorpay";
import { checkRateLimit, writeLimiter } from "@/lib/rate-limit";

// POST /api/disputes — Create dispute from order
export async function POST(req: NextRequest) {
    try {
        // Rate limit write operations
        const rateLimited = await checkRateLimit(req, writeLimiter);
        if (rateLimited) return rateLimited;

        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { orderId, reason, description } = await req.json();

        if (!orderId || !reason) {
            return NextResponse.json({ error: "orderId and reason are required" }, { status: 400 });
        }

        // Validate reason
        if (!["NOT_DELIVERED", "NOT_AS_DESCRIBED", "OTHER"].includes(reason)) {
            return NextResponse.json({ error: "Invalid reason" }, { status: 400 });
        }

        // Fetch order
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: { listing: true, dispute: true },
        });

        if (!order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        // Only buyer can raise dispute
        if (order.buyerId !== session.user.id) {
            return NextResponse.json({ error: "Only the buyer can raise a dispute" }, { status: 403 });
        }

        // Can only dispute delivered or shipped orders
        const disputableStatuses = ["DELIVERED", "SHIPPED", "IN_TRANSIT", "OUT_FOR_DELIVERY"];
        if (!disputableStatuses.includes(order.status)) {
            return NextResponse.json(
                { error: `Cannot dispute an order in ${order.status} status` },
                { status: 400 }
            );
        }

        // Check for existing dispute
        if (order.dispute) {
            return NextResponse.json({ error: "A dispute already exists for this order" }, { status: 400 });
        }

        // Create dispute
        const dispute = await prisma.dispute.create({
            data: {
                orderId,
                raisedById: session.user.id,
                reason,
                description: description || null,
                status: "OPEN",
            },
        });

        // Update order status
        await prisma.order.update({
            where: { id: orderId },
            data: { status: "DISPUTED" },
        });

        await prisma.orderStatusHistory.create({
            data: {
                orderId,
                status: "DISPUTED",
                changedBy: session.user.id,
                notes: `Dispute raised: ${reason}`,
            },
        });

        // Tier 1 auto-resolution: NOT_DELIVERED after eta passed
        let autoResolved = false;
        if (reason === "NOT_DELIVERED") {
            // Check if shipment tracking shows no delivery
            const shipment = await prisma.shipment.findUnique({ where: { orderId } });
            if (!shipment || (shipment.trackingStatus !== "DELIVERED" && shipment.estimatedDeliveryDate && new Date() > new Date(shipment.estimatedDeliveryDate))) {
                // Auto-resolve: full refund
                await prisma.dispute.update({
                    where: { id: dispute.id },
                    data: {
                        status: "AUTO_RESOLVED",
                        resolution: "REFUND_FULL",
                        resolvedAt: new Date(),
                        adminNotes: "Auto-resolved: item not delivered past estimated date",
                    },
                });

                await prisma.order.update({
                    where: { id: orderId },
                    data: { status: "REFUNDED" },
                });

                await prisma.orderStatusHistory.create({
                    data: {
                        orderId,
                        status: "REFUNDED",
                        changedBy: "system",
                        notes: "Auto-refund: item not delivered past estimated date",
                    },
                });

                // Trigger Razorpay refund
                const refundResult = await initiateRazorpayRefund(orderId);
                if (!refundResult.success) {
                    console.error(`[Dispute Auto-Resolve] Refund failed for order ${orderId}:`, refundResult.error);
                }

                autoResolved = true;
            }
        }

        // Notify seller
        await notifyDisputeOpened(orderId, order.sellerId, reason);

        return NextResponse.json({
            dispute,
            autoResolved,
        }, { status: 201 });
    } catch (error) {
        console.error("Create dispute error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

// GET /api/disputes — List user's disputes
export async function GET() {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Find disputes where user is buyer or seller of the order
        const disputes = await prisma.dispute.findMany({
            where: {
                order: {
                    OR: [
                        { buyerId: session.user.id },
                        { sellerId: session.user.id },
                    ],
                },
            },
            orderBy: { createdAt: "desc" },
            include: {
                order: {
                    include: {
                        listing: {
                            include: {
                                images: { orderBy: { position: "asc" }, take: 1 },
                                category: { select: { name: true } },
                            },
                        },
                    },
                },
                evidence: true,
            },
        });

        return NextResponse.json({ disputes });
    } catch (error) {
        console.error("List disputes error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notifyDisputeResolved } from "@/lib/notifications";
import { initiateRazorpayRefund } from "@/lib/razorpay";
import { getConfig } from "@/lib/config";

// POST /api/disputes/[id]/resolve — Admin resolves dispute (Tier 3)
export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Admin only
        if (session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Admin access required" }, { status: 403 });
        }

        const { id } = await params;
        const { resolution, adminNotes } = await req.json();

        if (!resolution || !["REFUND_FULL", "REFUND_PARTIAL", "RELEASE_TO_SELLER"].includes(resolution)) {
            return NextResponse.json(
                { error: "Valid resolution required: REFUND_FULL, REFUND_PARTIAL, or RELEASE_TO_SELLER" },
                { status: 400 }
            );
        }

        const dispute = await prisma.dispute.findUnique({
            where: { id },
            include: { order: true },
        });

        if (!dispute) {
            return NextResponse.json({ error: "Dispute not found" }, { status: 404 });
        }

        if (dispute.status === "RESOLVED" || dispute.status === "AUTO_RESOLVED") {
            return NextResponse.json({ error: "Dispute is already resolved" }, { status: 400 });
        }

        // Resolve dispute
        const resolved = await prisma.dispute.update({
            where: { id },
            data: {
                status: "RESOLVED",
                resolution,
                adminNotes: adminNotes || null,
                resolvedAt: new Date(),
            },
        });

        // Apply resolution to order
        switch (resolution) {
            case "REFUND_FULL":
                await prisma.order.update({
                    where: { id: dispute.orderId },
                    data: { status: "REFUNDED" },
                });
                await prisma.orderStatusHistory.create({
                    data: {
                        orderId: dispute.orderId,
                        status: "REFUNDED",
                        changedBy: session.user.id,
                        notes: `Admin resolved: full refund. ${adminNotes || ""}`,
                    },
                });
                // Trigger Razorpay refund
                const fullRefundResult = await initiateRazorpayRefund(dispute.orderId);
                if (!fullRefundResult.success) {
                    console.error(`[Dispute Resolve] Full refund failed for order ${dispute.orderId}:`, fullRefundResult.error);
                }
                break;

            case "REFUND_PARTIAL":
                await prisma.order.update({
                    where: { id: dispute.orderId },
                    data: { status: "REFUNDED" },
                });
                await prisma.orderStatusHistory.create({
                    data: {
                        orderId: dispute.orderId,
                        status: "REFUNDED",
                        changedBy: session.user.id,
                        notes: `Admin resolved: partial refund. ${adminNotes || ""}`,
                    },
                });
                // Trigger Razorpay partial refund
                const partialPct = await getConfig("partial_refund_percentage", 0.5);
                const partialRefundResult = await initiateRazorpayRefund(
                    dispute.orderId,
                    Math.round(dispute.order.totalAmount * partialPct)
                );
                if (!partialRefundResult.success) {
                    console.error(`[Dispute Resolve] Partial refund failed for order ${dispute.orderId}:`, partialRefundResult.error);
                }
                break;

            case "RELEASE_TO_SELLER":
                await prisma.order.update({
                    where: { id: dispute.orderId },
                    data: { status: "ESCROW_RELEASED" },
                });
                await prisma.orderStatusHistory.create({
                    data: {
                        orderId: dispute.orderId,
                        status: "ESCROW_RELEASED",
                        changedBy: session.user.id,
                        notes: `Admin resolved: released to seller. ${adminNotes || ""}`,
                    },
                });
                // Create payout
                await prisma.payout.create({
                    data: {
                        orderId: dispute.orderId,
                        sellerId: dispute.order.sellerId,
                        amount: dispute.order.sellerPayout,
                        status: "PROCESSING",
                    },
                });
                break;
        }

        // Audit log
        await prisma.adminAuditLog.create({
            data: {
                adminId: session.user.id,
                action: "resolve_dispute",
                entityType: "dispute",
                entityId: id,
                details: { resolution, adminNotes, orderId: dispute.orderId },
            },
        });

        // Notify both parties
        await notifyDisputeResolved(
            dispute.orderId,
            dispute.order.buyerId,
            dispute.order.sellerId,
            resolution
        );

        return NextResponse.json(resolved);
    } catch (error) {
        console.error("Resolve dispute error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

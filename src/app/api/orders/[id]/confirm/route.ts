import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// POST /api/orders/[id]/confirm — Buyer confirms delivery
export async function POST(
    _req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { id } = await params;

        const order = await prisma.order.findUnique({ where: { id } });

        if (!order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        // Only buyer can confirm
        if (order.buyerId !== session.user.id) {
            return NextResponse.json({ error: "Only the buyer can confirm delivery" }, { status: 403 });
        }

        // Must be in DELIVERED status
        if (order.status !== "DELIVERED") {
            return NextResponse.json(
                { error: `Order must be in DELIVERED status to confirm. Current: ${order.status}` },
                { status: 400 }
            );
        }

        // Atomic escrow release: all steps in a single transaction
        const updated = await prisma.$transaction(async (tx) => {
            // 1. Mark as BUYER_CONFIRMED
            const confirmed = await tx.order.update({
                where: { id },
                data: {
                    status: "BUYER_CONFIRMED",
                    buyerConfirmedAt: new Date(),
                },
            });

            await tx.orderStatusHistory.create({
                data: {
                    orderId: id,
                    status: "BUYER_CONFIRMED",
                    changedBy: session.user.id,
                    notes: "Buyer confirmed receipt of item",
                },
            });

            // 2. Release escrow
            await tx.order.update({
                where: { id },
                data: { status: "ESCROW_RELEASED" },
            });

            await tx.orderStatusHistory.create({
                data: {
                    orderId: id,
                    status: "ESCROW_RELEASED",
                    changedBy: "system",
                    notes: "Escrow released, payout initiated",
                },
            });

            // 3. Update listing to SOLD
            await tx.listing.update({
                where: { id: order.listingId },
                data: { status: "SOLD" },
            });

            // 4. Create payout record
            await tx.payout.create({
                data: {
                    orderId: id,
                    sellerId: order.sellerId,
                    amount: order.sellerPayout,
                    status: "PROCESSING",
                },
            });

            return confirmed;
        });

        return NextResponse.json({
            message: "Delivery confirmed. Escrow released, payout initiated.",
            order: updated,
        });
    } catch (error) {
        console.error("Confirm delivery error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

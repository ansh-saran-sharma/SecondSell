import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getTracking } from "@/lib/shiprocket";

// GET /api/shipping/[orderId] — Get shipment tracking info
export async function GET(
    _req: Request,
    { params }: { params: Promise<{ orderId: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { orderId } = await params;

        // Fetch order + shipment
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: {
                shipment: {
                    include: {
                        events: { orderBy: { eventTime: "desc" } },
                    },
                },
            },
        });

        if (!order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        // Only buyer, seller, or admin
        if (
            order.buyerId !== session.user.id &&
            order.sellerId !== session.user.id &&
            session.user.role !== "ADMIN"
        ) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        if (!order.shipment) {
            return NextResponse.json({ error: "No shipment found for this order" }, { status: 404 });
        }

        // Fetch live tracking from Shiprocket if AWB exists
        let liveTracking = null;
        if (order.shipment.awbCode) {
            try {
                liveTracking = await getTracking(order.shipment.awbCode);
            } catch {
                // Fallback to DB events if live tracking fails
            }
        }

        return NextResponse.json({
            shipment: order.shipment,
            liveTracking,
        });
    } catch (error) {
        console.error("Get tracking error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

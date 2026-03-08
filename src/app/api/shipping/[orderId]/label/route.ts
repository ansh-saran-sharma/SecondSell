import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getShippingLabel } from "@/lib/shiprocket";

// POST /api/shipping/[orderId]/label — Generate or fetch shipping label
export async function POST(
    _req: Request,
    { params }: { params: Promise<{ orderId: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { orderId } = await params;

        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: { shipment: true },
        });

        if (!order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        // Only seller or admin
        if (order.sellerId !== session.user.id && session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Only seller can generate shipping label" }, { status: 403 });
        }

        if (!order.shipment) {
            return NextResponse.json({ error: "No shipment found" }, { status: 404 });
        }

        // Return cached label if exists
        if (order.shipment.shippingLabelUrl) {
            return NextResponse.json({ labelUrl: order.shipment.shippingLabelUrl });
        }

        // Generate via Shiprocket
        const labelUrl = await getShippingLabel(order.shipment.shiprocketShipmentId || "");

        // Save to DB
        if (labelUrl) {
            await prisma.shipment.update({
                where: { id: order.shipment.id },
                data: { shippingLabelUrl: labelUrl },
            });
        }

        return NextResponse.json({ labelUrl });
    } catch (error) {
        console.error("Generate label error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

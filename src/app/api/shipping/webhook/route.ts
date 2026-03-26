import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mapShiprocketStatus, shouldAutoRelease } from "@/lib/shiprocket";
import { verifyShiprocketWebhook } from "@/lib/webhook-verify";
import { checkRateLimit, webhookLimiter, getClientIp } from "@/lib/rate-limit";
import { getConfig } from "@/lib/config";

// POST /api/shipping/webhook — Shiprocket tracking webhook
export async function POST(req: NextRequest) {
    try {
        // Rate limit webhooks
        const rateLimited = await checkRateLimit(req, webhookLimiter);
        if (rateLimited) return rateLimited;

        // Verify webhook source
        const clientIp = getClientIp(req);
        const token = req.headers.get("x-api-key") || undefined;
        if (!verifyShiprocketWebhook(clientIp, token)) {
            console.warn("Shiprocket webhook: rejected from IP", clientIp);
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();

        const {
            order_id: shiprocketOrderId,
            awb: awbCode,
            current_status,
            current_status_id,
            scans,
            etd,
        } = body;

        // Find shipment by AWB or Shiprocket order ID
        const shipment = await prisma.shipment.findFirst({
            where: {
                OR: [
                    { awbCode: awbCode || undefined },
                    { shiprocketOrderId: shiprocketOrderId ? String(shiprocketOrderId) : undefined },
                ],
            },
            include: { order: true },
        });

        if (!shipment) {
            console.warn("Shiprocket webhook: shipment not found", { shiprocketOrderId, awbCode });
            return NextResponse.json({ received: true, matched: false });
        }

        // Map Shiprocket status to our enum
        const newTrackingStatus = mapShiprocketStatus(current_status_id || 0);

        // Update shipment tracking status
        const updateData: any = {
            trackingStatus: newTrackingStatus,
        };

        if (etd) {
            updateData.estimatedDeliveryDate = new Date(etd);
        }

        if (newTrackingStatus === "DELIVERED") {
            updateData.actualDeliveryDate = new Date();
        }

        await prisma.shipment.update({
            where: { id: shipment.id },
            data: updateData,
        });

        // Record tracking events from scans
        if (scans && Array.isArray(scans)) {
            for (const scan of scans) {
                // Avoid duplicates by checking existing events
                const existing = await prisma.shipmentEvent.findFirst({
                    where: {
                        shipmentId: shipment.id,
                        eventTime: new Date(scan.date),
                        status: scan.status || scan.activity,
                    },
                });

                if (!existing) {
                    await prisma.shipmentEvent.create({
                        data: {
                            shipmentId: shipment.id,
                            status: scan.status || scan.activity || current_status,
                            location: scan.location || "",
                            description: scan.activity || "",
                            eventTime: new Date(scan.date),
                        },
                    });
                }
            }
        }

        // Map tracking status to order status and update
        const orderStatusMap: Record<string, string> = {
            PICKED_UP: "SHIPPED",
            IN_TRANSIT: "IN_TRANSIT",
            OUT_FOR_DELIVERY: "OUT_FOR_DELIVERY",
            DELIVERED: "DELIVERED",
        };

        const newOrderStatus = orderStatusMap[newTrackingStatus];
        if (newOrderStatus && shipment.order.status !== newOrderStatus) {
            await prisma.order.update({
                where: { id: shipment.orderId },
                data: { status: newOrderStatus as any },
            });

            await prisma.orderStatusHistory.create({
                data: {
                    orderId: shipment.orderId,
                    status: newOrderStatus as any,
                    changedBy: "shiprocket_webhook",
                    notes: `Tracking update: ${current_status}`,
                },
            });

            // If delivered, set auto-release timer
            if (newOrderStatus === "DELIVERED") {
                const autoReleaseHours = await getConfig("escrow_auto_release_hours", 168);
                const autoReleaseAt = new Date(Date.now() + autoReleaseHours * 60 * 60 * 1000);
                await prisma.order.update({
                    where: { id: shipment.orderId },
                    data: { autoReleaseAt },
                });
            }
        }

        // Check auto-release for delivered orders
        if (newTrackingStatus === "DELIVERED" && shipment.order.autoReleaseAt) {
            if (await shouldAutoRelease(shipment.order.autoReleaseAt)) {
                // Auto-release escrow
                await prisma.order.update({
                    where: { id: shipment.orderId },
                    data: { status: "ESCROW_RELEASED" },
                });

                await prisma.orderStatusHistory.create({
                    data: {
                        orderId: shipment.orderId,
                        status: "ESCROW_RELEASED",
                        changedBy: "system",
                        notes: "Auto-released after 7 days post-delivery",
                    },
                });

                // Mark listing as SOLD
                await prisma.listing.update({
                    where: { id: shipment.order.listingId },
                    data: { status: "SOLD" },
                });

                // Create payout
                await prisma.payout.create({
                    data: {
                        orderId: shipment.orderId,
                        sellerId: shipment.order.sellerId,
                        amount: shipment.order.sellerPayout,
                        status: "PROCESSING",
                    },
                });
            }
        }

        return NextResponse.json({ received: true, matched: true });
    } catch (error) {
        console.error("Shiprocket webhook error:", error);
        return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
    }
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyRazorpayWebhook } from "@/lib/webhook-verify";
import { checkRateLimit, webhookLimiter } from "@/lib/rate-limit";

// POST /api/payments/webhook — Razorpay webhook handler
export async function POST(req: NextRequest) {
    try {
        // Rate limit webhooks
        const rateLimited = await checkRateLimit(req, webhookLimiter);
        if (rateLimited) return rateLimited;

        const rawBody = await req.text();
        const signature = req.headers.get("x-razorpay-signature") || "";

        // Verify signature
        if (!verifyRazorpayWebhook(rawBody, signature)) {
            console.warn("Razorpay webhook: invalid signature");
            return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
        }

        const body = JSON.parse(rawBody);
        const event = body.event;

        switch (event) {
            case "payment.captured": {
                const payment = body.payload?.payment?.entity;
                if (!payment) break;

                const orderId = payment.notes?.orderId;
                if (!orderId) break;

                // Update payment record
                await prisma.payment.upsert({
                    where: { orderId },
                    create: {
                        orderId,
                        razorpayOrderId: payment.order_id,
                        razorpayPaymentId: payment.id,
                        amount: payment.amount,
                        currency: payment.currency || "INR",
                        status: "CAPTURED",
                        method: payment.method,
                    },
                    update: {
                        razorpayPaymentId: payment.id,
                        status: "CAPTURED",
                        method: payment.method,
                    },
                });

                // Update order status
                await prisma.order.update({
                    where: { id: orderId },
                    data: { status: "PAID_PENDING_SHIPMENT" },
                });

                await prisma.orderStatusHistory.create({
                    data: {
                        orderId,
                        status: "PAID_PENDING_SHIPMENT",
                        changedBy: "razorpay_webhook",
                        notes: `Payment captured: ${payment.id}`,
                    },
                });

                break;
            }

            case "payment.failed": {
                const payment = body.payload?.payment?.entity;
                if (!payment) break;

                const orderId = payment.notes?.orderId;
                if (!orderId) break;

                await prisma.payment.upsert({
                    where: { orderId },
                    create: {
                        orderId,
                        razorpayOrderId: payment.order_id,
                        razorpayPaymentId: payment.id,
                        amount: payment.amount,
                        currency: payment.currency || "INR",
                        status: "FAILED",
                        method: payment.method,
                    },
                    update: {
                        razorpayPaymentId: payment.id,
                        status: "FAILED",
                        method: payment.method,
                    },
                });

                break;
            }

            case "refund.processed": {
                const refund = body.payload?.refund?.entity;
                if (!refund) break;

                const paymentRecord = await prisma.payment.findFirst({
                    where: { razorpayPaymentId: refund.payment_id },
                });

                if (paymentRecord) {
                    await prisma.payment.update({
                        where: { id: paymentRecord.id },
                        data: {
                            status: refund.amount === paymentRecord.amount ? "REFUNDED" : "PARTIALLY_REFUNDED",
                            refundAmount: refund.amount,
                            refundId: refund.id,
                        },
                    });

                    const order = await prisma.order.findUnique({ where: { id: paymentRecord.orderId } });
                    if (order) {
                        await prisma.order.update({
                            where: { id: order.id },
                            data: { status: "REFUNDED" },
                        });

                        await prisma.orderStatusHistory.create({
                            data: {
                                orderId: order.id,
                                status: "REFUNDED",
                                changedBy: "razorpay_webhook",
                                notes: `Refund processed: ${refund.id}`,
                            },
                        });
                    }
                }

                break;
            }
        }

        return NextResponse.json({ received: true });
    } catch (error) {
        console.error("Razorpay webhook error:", error);
        return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
    }
}

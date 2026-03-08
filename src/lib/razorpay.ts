/**
 * Razorpay Refund Helper
 *
 * Initiates a refund via the Razorpay Refund API and updates
 * the corresponding Payment record in the database.
 *
 * In development (no RAZORPAY_KEY_SECRET set), logs the refund
 * intent and still updates the Payment record for consistency.
 */

import { prisma } from "@/lib/prisma";

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID;
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;

interface RefundResult {
    success: boolean;
    refundId?: string;
    error?: string;
    devMode?: boolean;
}

/**
 * Initiate a Razorpay refund for an order.
 *
 * @param orderId - The internal order ID
 * @param amount - Refund amount in paise. If omitted, full refund.
 * @returns RefundResult indicating success or failure
 */
export async function initiateRazorpayRefund(
    orderId: string,
    amount?: number
): Promise<RefundResult> {
    // Look up the payment record
    const payment = await prisma.payment.findUnique({
        where: { orderId },
    });

    if (!payment) {
        console.warn(`[Refund] No payment record found for order ${orderId}`);
        return { success: false, error: "No payment record found" };
    }

    if (!payment.razorpayPaymentId) {
        console.warn(`[Refund] No Razorpay payment ID for order ${orderId}`);
        return { success: false, error: "No Razorpay payment ID" };
    }

    const refundAmount = amount ?? payment.amount;
    const isPartial = refundAmount < payment.amount;

    // Development mode: skip actual Razorpay API call
    if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
        console.log(`⚠️  [DEV] Razorpay refund skipped — would refund ₹${refundAmount / 100} for payment ${payment.razorpayPaymentId}`);

        // Still update the Payment record for consistency
        await prisma.payment.update({
            where: { id: payment.id },
            data: {
                status: isPartial ? "PARTIALLY_REFUNDED" : "REFUNDED",
                refundAmount: refundAmount,
                refundId: `refund_dev_${Date.now()}`,
            },
        });

        return { success: true, refundId: `refund_dev_${Date.now()}`, devMode: true };
    }

    // Production: call Razorpay Refund API
    try {
        const credentials = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString("base64");

        const response = await fetch(
            `https://api.razorpay.com/v1/payments/${payment.razorpayPaymentId}/refund`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Basic ${credentials}`,
                },
                body: JSON.stringify({
                    amount: refundAmount,
                    speed: "normal", // "normal" (5-7 days) or "optimum" (instant if eligible)
                    notes: {
                        orderId,
                        reason: isPartial ? "partial_refund" : "full_refund",
                    },
                }),
            }
        );

        if (!response.ok) {
            const errorBody = await response.text();
            console.error(`[Refund] Razorpay API error for order ${orderId}:`, errorBody);
            return { success: false, error: `Razorpay API error: ${response.status}` };
        }

        const refund = await response.json();

        // Update Payment record
        await prisma.payment.update({
            where: { id: payment.id },
            data: {
                status: isPartial ? "PARTIALLY_REFUNDED" : "REFUNDED",
                refundAmount: refundAmount,
                refundId: refund.id,
            },
        });

        console.log(`[Refund] Successfully initiated refund ${refund.id} for order ${orderId}`);
        return { success: true, refundId: refund.id };
    } catch (error) {
        console.error(`[Refund] Failed to initiate refund for order ${orderId}:`, error);
        return { success: false, error: "Refund API call failed" };
    }
}

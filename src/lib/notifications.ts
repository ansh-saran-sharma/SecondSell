/**
 * Notification Service
 *
 * Sends notifications via multiple channels:
 * - IN_APP: stored in DB, shown in notification dropdown
 * - EMAIL: via Resend (stubbed in dev)
 * - SMS: via MSG91 (stubbed in dev)
 * - PUSH: via Web Push API (future)
 *
 * In DEVELOPMENT: email and SMS are logged to console.
 * In PRODUCTION: set RESEND_API_KEY and MSG91_AUTH_KEY.
 */

import { prisma } from "@/lib/prisma";

const IS_DEV = !process.env.RESEND_API_KEY;

// ============================================================
// Types
// ============================================================

export type NotificationType =
    | "listing_live"
    | "listing_sold"
    | "order_created"
    | "payment_received"
    | "order_shipped"
    | "order_delivered"
    | "order_confirmed"
    | "escrow_released"
    | "payout_initiated"
    | "dispute_opened"
    | "dispute_resolved"
    | "new_favorite"
    | "price_drop";

interface SendNotificationInput {
    userId: string;
    type: NotificationType;
    title: string;
    body: string;
    data?: Record<string, any>;
    channels?: ("IN_APP" | "EMAIL" | "SMS")[];
}

// User contact info fetched once per notification
interface UserContact {
    email: string | null;
    phone: string | null;
}

// ============================================================
// HTML Escaping (prevents XSS in email templates)
// ============================================================

function escapeHtml(str: string): string {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// ============================================================
// Core: Send Notification
// ============================================================

export async function sendNotification(input: SendNotificationInput) {
    const channels = input.channels || ["IN_APP"];

    // Fetch user contact info ONCE if email or SMS channels are needed
    let contact: UserContact = { email: null, phone: null };
    if (channels.includes("EMAIL") || channels.includes("SMS")) {
        const user = await prisma.user.findUnique({
            where: { id: input.userId },
            select: { email: true, phone: true },
        });
        contact = { email: user?.email || null, phone: user?.phone || null };
    }

    const results = await Promise.allSettled(
        channels.map((channel) => sendViaChannel(channel, input, contact))
    );

    return results;
}

async function sendViaChannel(
    channel: "IN_APP" | "EMAIL" | "SMS",
    input: SendNotificationInput,
    contact: UserContact
) {
    switch (channel) {
        case "IN_APP":
            return sendInApp(input);
        case "EMAIL":
            return sendEmail(input, contact.email);
        case "SMS":
            return sendSMS(input, contact.phone);
    }
}

// ============================================================
// IN_APP — Save to DB
// ============================================================

async function sendInApp(input: SendNotificationInput) {
    return prisma.notification.create({
        data: {
            userId: input.userId,
            type: input.type,
            channel: "IN_APP",
            title: input.title,
            body: input.body,
            data: input.data || undefined,
            sentAt: new Date(),
        },
    });
}

// ============================================================
// EMAIL — Resend (stubbed in dev)
// ============================================================

async function sendEmail(input: SendNotificationInput, email: string | null) {
    if (!email) return null;

    if (IS_DEV) {
        console.log(`📧 [EMAIL STUB] To: ${email}`);
        console.log(`   Subject: ${input.title}`);
        console.log(`   Body: ${input.body}`);

        // Still record in DB
        return prisma.notification.create({
            data: {
                userId: input.userId,
                type: input.type,
                channel: "EMAIL",
                title: input.title,
                body: input.body,
                data: input.data || undefined,
                sentAt: new Date(),
            },
        });
    }

    // Production: Resend API
    try {
        const res = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                from: process.env.RESEND_FROM_EMAIL || "SecondSell <noreply@secondsell.in>",
                to: email,
                subject: input.title,
                html: buildEmailHtml(input.title, input.body),
            }),
        });

        const result = await res.json();

        return prisma.notification.create({
            data: {
                userId: input.userId,
                type: input.type,
                channel: "EMAIL",
                title: input.title,
                body: input.body,
                data: { ...input.data, resendId: result.id },
                sentAt: new Date(),
            },
        });
    } catch (error) {
        console.error("Resend email error:", error);
        return null;
    }
}

function buildEmailHtml(title: string, body: string): string {
    // Escape user-generated content to prevent XSS
    const safeTitle = escapeHtml(title);
    const safeBody = escapeHtml(body);

    return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px;">
      <div style="text-align: center; margin-bottom: 24px;">
        <span style="font-size: 24px; font-weight: 800; background: linear-gradient(135deg, #FF6B35, #FF8C42); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">SecondSell</span>
      </div>
      <h2 style="font-size: 18px; font-weight: 600; margin-bottom: 12px;">${safeTitle}</h2>
      <p style="color: #6b7280; font-size: 14px; line-height: 1.6;">${safeBody}</p>
      <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
      <p style="color: #9ca3af; font-size: 12px; text-align: center;">SecondSell — India's C2C Marketplace</p>
    </div>
  `;
}

// ============================================================
// SMS — MSG91 (stubbed in dev)
// ============================================================

async function sendSMS(input: SendNotificationInput, phone: string | null) {
    if (!phone) return null;

    if (IS_DEV) {
        console.log(`📱 [SMS STUB] To: ${phone}`);
        console.log(`   Message: ${input.body}`);

        return prisma.notification.create({
            data: {
                userId: input.userId,
                type: input.type,
                channel: "SMS",
                title: input.title,
                body: input.body,
                data: input.data || undefined,
                sentAt: new Date(),
            },
        });
    }

    // Production: MSG91 API
    try {
        await fetch("https://api.msg91.com/api/v5/flow/", {
            method: "POST",
            headers: {
                authkey: process.env.MSG91_AUTH_KEY || "",
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                template_id: process.env.MSG91_TEMPLATE_ID,
                short_url: "0",
                recipients: [{ mobiles: phone, message: input.body }],
            }),
        });

        return prisma.notification.create({
            data: {
                userId: input.userId,
                type: input.type,
                channel: "SMS",
                title: input.title,
                body: input.body,
                data: input.data || undefined,
                sentAt: new Date(),
            },
        });
    } catch (error) {
        console.error("MSG91 SMS error:", error);
        return null;
    }
}

// ============================================================
// Notification Trigger Helpers (used throughout the app)
// ============================================================

export async function notifyOrderCreated(orderId: string, buyerId: string, sellerId: string, listingTitle: string) {
    await sendNotification({
        userId: buyerId,
        type: "order_created",
        title: "Order Placed!",
        body: `Your order for "${listingTitle}" has been placed. Payment is held securely in escrow.`,
        data: { orderId },
        channels: ["IN_APP", "EMAIL"],
    });

    await sendNotification({
        userId: sellerId,
        type: "order_created",
        title: "New Sale!",
        body: `Someone purchased "${listingTitle}". Please ship the item within 48 hours.`,
        data: { orderId },
        channels: ["IN_APP", "EMAIL", "SMS"],
    });
}

export async function notifyOrderShipped(orderId: string, buyerId: string, courierName: string, awbCode: string) {
    await sendNotification({
        userId: buyerId,
        type: "order_shipped",
        title: "Order Shipped!",
        body: `Your order has been shipped via ${courierName}. Tracking: ${awbCode}`,
        data: { orderId, courierName, awbCode },
        channels: ["IN_APP", "EMAIL"],
    });
}

export async function notifyOrderDelivered(orderId: string, buyerId: string) {
    await sendNotification({
        userId: buyerId,
        type: "order_delivered",
        title: "Order Delivered!",
        body: "Your order has been delivered. Please inspect and confirm receipt within 48 hours.",
        data: { orderId },
        channels: ["IN_APP", "EMAIL", "SMS"],
    });
}

export async function notifyEscrowReleased(orderId: string, sellerId: string, payoutAmount: number) {
    const formatted = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(payoutAmount / 100);
    await sendNotification({
        userId: sellerId,
        type: "escrow_released",
        title: "Payout Initiated!",
        body: `Escrow released! ${formatted} payout is being processed to your account.`,
        data: { orderId, payoutAmount },
        channels: ["IN_APP", "EMAIL"],
    });
}

export async function notifyDisputeOpened(orderId: string, sellerId: string, reason: string) {
    await sendNotification({
        userId: sellerId,
        type: "dispute_opened",
        title: "Dispute Opened",
        body: `A dispute has been raised on your order: "${reason}". Please respond with evidence.`,
        data: { orderId },
        channels: ["IN_APP", "EMAIL"],
    });
}

export async function notifyDisputeResolved(orderId: string, buyerId: string, sellerId: string, resolution: string) {
    const resMsg: Record<string, string> = {
        REFUND_FULL: "Full refund has been issued to the buyer.",
        REFUND_PARTIAL: "Partial refund has been issued.",
        RELEASE_TO_SELLER: "Payment has been released to the seller.",
    };

    const msg = resMsg[resolution] || `Resolution: ${resolution}`;

    await sendNotification({
        userId: buyerId,
        type: "dispute_resolved",
        title: "Dispute Resolved",
        body: `Your dispute has been resolved. ${msg}`,
        data: { orderId, resolution },
        channels: ["IN_APP", "EMAIL"],
    });

    await sendNotification({
        userId: sellerId,
        type: "dispute_resolved",
        title: "Dispute Resolved",
        body: `Dispute on your order has been resolved. ${msg}`,
        data: { orderId, resolution },
        channels: ["IN_APP", "EMAIL"],
    });
}

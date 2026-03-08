import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/notifications — list user's notifications
export async function GET(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const limit = Math.min(Number(req.nextUrl.searchParams.get("limit")) || 30, 100);
        const unreadOnly = req.nextUrl.searchParams.get("unread") === "true";

        const where: any = { userId: session.user.id, channel: "IN_APP" };
        if (unreadOnly) where.readAt = null;

        const [notifications, unreadCount] = await Promise.all([
            prisma.notification.findMany({
                where,
                orderBy: { createdAt: "desc" },
                take: limit,
            }),
            prisma.notification.count({
                where: { userId: session.user.id, channel: "IN_APP", readAt: null },
            }),
        ]);

        return NextResponse.json({ notifications, unreadCount });
    } catch (error) {
        console.error("List notifications error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

// PATCH /api/notifications — mark all as read
export async function PATCH() {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        await prisma.notification.updateMany({
            where: { userId: session.user.id, channel: "IN_APP", readAt: null },
            data: { readAt: new Date() },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Mark all read error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Widget query functions — each returns its own data shape
const widgetQueries = {
    async users() {
        const [total, new30d] = await Promise.all([
            prisma.user.count(),
            prisma.user.count({ where: { createdAt: { gte: daysAgo(30) } } }),
        ]);
        return { total, new30d };
    },

    async listings() {
        const [total, active] = await Promise.all([
            prisma.listing.count(),
            prisma.listing.count({ where: { status: "ACTIVE" } }),
        ]);
        return { total, active };
    },

    async orders() {
        const [total, last30d] = await Promise.all([
            prisma.order.count(),
            prisma.order.count({ where: { createdAt: { gte: daysAgo(30) } } }),
        ]);
        return { total, last30d };
    },

    async revenue() {
        const [totalAgg, recentAgg] = await Promise.all([
            prisma.order.aggregate({
                _sum: { totalAmount: true },
                where: { status: { notIn: ["CANCELLED", "REFUNDED", "PENDING_PAYMENT"] } },
            }),
            prisma.order.aggregate({
                _sum: { totalAmount: true, sellerCommission: true, gstAmount: true },
                where: {
                    createdAt: { gte: daysAgo(30) },
                    status: { notIn: ["CANCELLED", "REFUNDED", "PENDING_PAYMENT"] },
                },
            }),
        ]);
        return {
            total: totalAgg._sum.totalAmount || 0,
            last30d: recentAgg._sum.totalAmount || 0,
            commission30d: (recentAgg._sum.sellerCommission || 0) + (recentAgg._sum.gstAmount || 0),
        };
    },

    async disputes() {
        const [open, total] = await Promise.all([
            prisma.dispute.count({ where: { status: { in: ["OPEN", "MANUAL_REVIEW"] } } }),
            prisma.dispute.count(),
        ]);
        return { open, total };
    },

    async recentOrders() {
        const orders = await prisma.order.findMany({
            where: { createdAt: { gte: daysAgo(7) } },
            select: { createdAt: true, totalAmount: true, status: true },
            orderBy: { createdAt: "asc" },
        });
        return orders;
    },
};

type WidgetName = keyof typeof widgetQueries;
const VALID_WIDGETS = Object.keys(widgetQueries) as WidgetName[];

function daysAgo(days: number): Date {
    return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

// GET /api/admin/stats — Admin dashboard KPIs
// Supports ?widget=users|listings|orders|revenue|disputes|recentOrders
// When no widget is specified, returns all (backward-compatible)
export async function GET(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id || session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Admin access required" }, { status: 403 });
        }

        const widget = req.nextUrl.searchParams.get("widget") as WidgetName | null;

        // Single widget refresh
        if (widget) {
            if (!VALID_WIDGETS.includes(widget)) {
                return NextResponse.json(
                    { error: `Invalid widget. Valid: ${VALID_WIDGETS.join(", ")}` },
                    { status: 400 }
                );
            }
            const data = await widgetQueries[widget]();
            return NextResponse.json({ [widget]: data });
        }

        // Full fetch — all widgets in parallel
        const [users, listings, orders, revenue, disputes, recentOrders] = await Promise.all([
            widgetQueries.users(),
            widgetQueries.listings(),
            widgetQueries.orders(),
            widgetQueries.revenue(),
            widgetQueries.disputes(),
            widgetQueries.recentOrders(),
        ]);

        return NextResponse.json({ users, listings, orders, revenue, disputes, recentOrders });
    } catch (error) {
        console.error("Admin stats error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

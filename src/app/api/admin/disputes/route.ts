import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/admin/disputes — List all disputes for admin queue
export async function GET(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id || session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Admin access required" }, { status: 403 });
        }

        const status = req.nextUrl.searchParams.get("status") || "";
        const page = Math.max(1, Number(req.nextUrl.searchParams.get("page")) || 1);
        const limit = 20;

        const where: any = {};
        if (status) where.status = status;

        const [disputes, total] = await Promise.all([
            prisma.dispute.findMany({
                where,
                orderBy: { createdAt: "desc" },
                include: {
                    order: {
                        select: {
                            id: true, totalAmount: true, status: true,
                            listing: { select: { title: true } },
                            buyer: { select: { email: true, profile: { select: { displayName: true } } } },
                            seller: { select: { email: true, profile: { select: { displayName: true } } } },
                        },
                    },
                    raisedBy: { select: { email: true, profile: { select: { displayName: true } } } },
                    evidence: true,
                },
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.dispute.count({ where }),
        ]);

        return NextResponse.json({ disputes, total, page, totalPages: Math.ceil(total / limit) });
    } catch (error) {
        console.error("Admin disputes error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

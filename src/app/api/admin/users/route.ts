import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/admin/users — List users with search/pagination
export async function GET(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id || session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Admin access required" }, { status: 403 });
        }

        const search = req.nextUrl.searchParams.get("search") || "";
        const page = Math.max(1, Number(req.nextUrl.searchParams.get("page")) || 1);
        const limit = 20;

        const where: any = {};
        if (search) {
            where.OR = [
                { email: { contains: search, mode: "insensitive" } },
                { phone: { contains: search } },
                { profile: { displayName: { contains: search, mode: "insensitive" } } },
            ];
        }

        const [users, total] = await Promise.all([
            prisma.user.findMany({
                where,
                select: {
                    id: true,
                    email: true,
                    phone: true,
                    role: true,
                    deletedAt: true,
                    bannedAt: true,
                    phoneVerified: true,
                    createdAt: true,
                    profile: { select: { displayName: true, city: true, avatarUrl: true } },
                    _count: { select: { listings: true, ordersAsBuyer: true, ordersAsSeller: true } },
                },
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.user.count({ where }),
        ]);

        return NextResponse.json({ users, total, page, totalPages: Math.ceil(total / limit) });
    } catch (error) {
        console.error("Admin users error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

// PATCH /api/admin/users — Ban/unban user
export async function PATCH(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id || session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Admin access required" }, { status: 403 });
        }

        const { userId, action } = await req.json();
        if (!userId || !["ban", "unban"].includes(action)) {
            return NextResponse.json({ error: "userId and action (ban/unban) required" }, { status: 400 });
        }

        const user = await prisma.user.update({
            where: { id: userId },
            data: { bannedAt: action === "ban" ? new Date() : null },
        });

        await prisma.adminAuditLog.create({
            data: {
                adminId: session.user.id,
                action: `${action}_user`,
                entityType: "user",
                entityId: userId,
                details: { action },
            },
        });

        return NextResponse.json({ success: true, banned: action === "ban" });
    } catch (error) {
        console.error("Admin ban/unban error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

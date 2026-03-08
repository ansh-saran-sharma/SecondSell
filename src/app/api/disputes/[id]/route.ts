import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/disputes/[id] — Get dispute details
export async function GET(
    _req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { id } = await params;

        const dispute = await prisma.dispute.findUnique({
            where: { id },
            include: {
                order: {
                    include: {
                        listing: {
                            include: {
                                images: { orderBy: { position: "asc" } },
                                category: { select: { name: true, slug: true } },
                            },
                        },
                        buyer: {
                            select: { id: true, email: true, profile: { select: { displayName: true } } },
                        },
                        seller: {
                            select: { id: true, email: true, profile: { select: { displayName: true } } },
                        },
                    },
                },
                raisedBy: {
                    select: { id: true, email: true, profile: { select: { displayName: true } } },
                },
                evidence: { orderBy: { createdAt: "desc" } },
            },
        });

        if (!dispute) {
            return NextResponse.json({ error: "Dispute not found" }, { status: 404 });
        }

        // Only buyer, seller, or admin
        if (
            dispute.order.buyerId !== session.user.id &&
            dispute.order.sellerId !== session.user.id &&
            session.user.role !== "ADMIN"
        ) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        return NextResponse.json(dispute);
    } catch (error) {
        console.error("Get dispute error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

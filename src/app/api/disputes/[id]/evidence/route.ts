import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, writeLimiter } from "@/lib/rate-limit";

// POST /api/disputes/[id]/evidence — Add evidence to dispute
export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        // Rate limit write operations
        const rateLimited = await checkRateLimit(req, writeLimiter);
        if (rateLimited) return rateLimited;

        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { id } = await params;
        const { type, url, description } = await req.json();

        if (!type) {
            return NextResponse.json({ error: "type is required (photo, screenshot, description)" }, { status: 400 });
        }

        const dispute = await prisma.dispute.findUnique({
            where: { id },
            include: { order: true },
        });

        if (!dispute) {
            return NextResponse.json({ error: "Dispute not found" }, { status: 404 });
        }

        // Only buyer or seller of the order can submit evidence
        if (
            dispute.order.buyerId !== session.user.id &&
            dispute.order.sellerId !== session.user.id
        ) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        // Can't add evidence to resolved disputes
        if (dispute.status === "RESOLVED" || dispute.status === "AUTO_RESOLVED") {
            return NextResponse.json({ error: "Dispute is already resolved" }, { status: 400 });
        }

        const evidence = await prisma.disputeEvidence.create({
            data: {
                disputeId: id,
                submittedBy: session.user.id,
                type,
                url: url || null,
                description: description || null,
            },
        });

        // If seller submits evidence, escalate to manual review (Tier 2 → Tier 3)
        if (dispute.order.sellerId === session.user.id && dispute.status === "OPEN") {
            await prisma.dispute.update({
                where: { id },
                data: { status: "MANUAL_REVIEW" },
            });
        }

        return NextResponse.json(evidence, { status: 201 });
    } catch (error) {
        console.error("Add evidence error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

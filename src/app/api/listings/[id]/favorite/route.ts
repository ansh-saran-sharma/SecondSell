import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/listings/[id]/favorite — check if current user has favorited
export async function GET(
    _req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ favorited: false });
        }

        const { id } = await params;

        const favorite = await prisma.favorite.findUnique({
            where: {
                userId_listingId: {
                    userId: session.user.id,
                    listingId: id,
                },
            },
        });

        return NextResponse.json({ favorited: !!favorite });
    } catch (error) {
        console.error("Check favorite error:", error);
        return NextResponse.json({ favorited: false });
    }
}

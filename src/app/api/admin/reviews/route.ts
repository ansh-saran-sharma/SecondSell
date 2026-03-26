import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";

// Ensure only admins can access
async function checkAdmin() {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
        throw new Error("Unauthorized");
    }
    return session.user;
}

export async function GET(request: Request) {
    try {
        await checkAdmin();

        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get("page") || "1");
        const search = searchParams.get("search") || "";
        const limit = 20;

        const whereCondition: any = {};
        
        if (search) {
            whereCondition.OR = [
                { name: { contains: search, mode: "insensitive" } },
                { text: { contains: search, mode: "insensitive" } },
            ];
        }

        const [reviews, total] = await Promise.all([
            prisma.review.findMany({
                where: whereCondition,
                orderBy: [
                    { isFeatured: "desc" },
                    { createdAt: "desc" }
                ],
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.review.count({ where: whereCondition }),
        ]);

        return NextResponse.json({
            reviews,
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
        });
    } catch (error: any) {
        if (error.message === "Unauthorized") return new NextResponse("Unauthorized", { status: 403 });
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

export async function PATCH(request: Request) {
    try {
        await checkAdmin();
        const body = await request.json();
        const { reviewId, isFeatured } = body;

        if (!reviewId) {
            return NextResponse.json({ error: "Missing reviewId" }, { status: 400 });
        }

        // Only allow up to 3 featured reviews if turning it ON
        if (isFeatured) {
            const currentFeaturedCount = await prisma.review.count({
                where: { isFeatured: true, id: { not: reviewId } }
            });
            if (currentFeaturedCount >= 3) {
                return NextResponse.json({ error: "You can only feature up to 3 reviews. Un-feature one first." }, { status: 400 });
            }
        }

        const updatedReview = await prisma.review.update({
            where: { id: reviewId },
            data: { isFeatured },
        });

        // Revalidate the Next.js cache so the home page updates instantly
        revalidatePath("/");

        return NextResponse.json(updatedReview);
    } catch (error: any) {
        console.error("Update review error:", error);
        if (error.message === "Unauthorized") return new NextResponse("Unauthorized", { status: 403 });
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/categories — Get all categories with subcategories
export async function GET() {
    try {
        const categories = await prisma.category.findMany({
            where: { isActive: true },
            orderBy: { sortOrder: "asc" },
            include: {
                subcategories: {
                    where: { isActive: true },
                    orderBy: { sortOrder: "asc" },
                },
            },
        });

        return NextResponse.json(categories);
    } catch (error) {
        console.error("Get categories error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

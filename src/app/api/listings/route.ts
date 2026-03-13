import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createListingSchema, listingSearchSchema } from "@/validators/listing.schema";
import { checkRateLimit, writeLimiter } from "@/lib/rate-limit";
import { sanitizeText, sanitizeMultiline } from "@/lib/sanitize";

// ============================================================
// POST /api/listings — Create new listing
// ============================================================
export async function POST(req: NextRequest) {
    try {
        // Rate limit write operations
        const rateLimited = await checkRateLimit(req, writeLimiter);
        if (rateLimited) return rateLimited;

        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const parsed = createListingSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json(
                { error: "Validation failed", details: parsed.error.flatten() },
                { status: 400 }
            );
        }

        const { title, description, categoryId, subcategoryId, condition, price, city, state, pincode } = parsed.data;

        // Sanitize user-generated text fields
        const safeTitle = sanitizeText(title, 100);
        const safeDescription = sanitizeMultiline(description, 5000);

        // Verify category exists
        const category = await prisma.category.findUnique({ where: { id: categoryId } });
        if (!category) {
            return NextResponse.json({ error: "Category not found" }, { status: 400 });
        }

        const listing = await prisma.listing.create({
            data: {
                sellerId: session.user.id,
                title: safeTitle,
                description: safeDescription,
                categoryId,
                subcategoryId: subcategoryId || null,
                condition,
                price,
                city,
                state: state || null,
                pincode,
                status: "DRAFT",
            },
            include: {
                category: true,
                subcategory: true,
                images: true,
                seller: {
                    select: { id: true, email: true, image: true, profile: { select: { displayName: true, city: true } } },
                },
            },
        });

        return NextResponse.json(listing, { status: 201 });
    } catch (error) {
        console.error("Create listing error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

// ============================================================
// GET /api/listings — Search & filter listings
// Supports PostgreSQL full-text search + promoted ranking
// ============================================================
export async function GET(req: NextRequest) {
    try {
        const params = Object.fromEntries(req.nextUrl.searchParams);
        const parsed = listingSearchSchema.safeParse(params);

        if (!parsed.success) {
            return NextResponse.json(
                { error: "Invalid filters", details: parsed.error.flatten() },
                { status: 400 }
            );
        }

        const { q, category, subcategory, condition, minPrice, maxPrice, city, sort, page, limit } = parsed.data;

        // Build where clause
        const where: any = {
            status: "ACTIVE",
            deletedAt: null,
        };

        // Text search: try FTS first, fall back to ILIKE
        if (q) {
            where.OR = [
                { title: { contains: q, mode: "insensitive" } },
                { description: { contains: q, mode: "insensitive" } },
            ];
        }

        if (category) {
            where.category = { slug: category };
        }

        if (subcategory) {
            where.subcategory = { slug: subcategory };
        }

        if (condition) {
            where.condition = condition;
        }

        if (minPrice !== undefined || maxPrice !== undefined) {
            where.price = {};
            if (minPrice !== undefined) where.price.gte = minPrice;
            if (maxPrice !== undefined) where.price.lte = maxPrice;
        }

        if (city) {
            where.city = { contains: city, mode: "insensitive" };
        }

        // Build orderBy — promoted listings always rank first
        const orderBy: any[] = [
            // Promoted listings first (active promotions)
            { isPromoted: "desc" },
            { promotedRankBoost: "desc" },
        ];

        switch (sort) {
            case "oldest":
                orderBy.push({ createdAt: "asc" });
                break;
            case "price_asc":
                orderBy.push({ price: "asc" });
                break;
            case "price_desc":
                orderBy.push({ price: "desc" });
                break;
            case "popular":
                orderBy.push({ viewsCount: "desc" });
                break;
            default: // "newest"
                orderBy.push({ createdAt: "desc" });
                break;
        }

        const skip = (page - 1) * limit;

        const [listings, total] = await Promise.all([
            prisma.listing.findMany({
                where,
                orderBy,
                skip,
                take: limit,
                include: {
                    category: { select: { name: true, slug: true } },
                    subcategory: { select: { name: true, slug: true } },
                    images: { orderBy: { position: "asc" }, take: 1 },
                    seller: {
                        select: {
                            id: true,
                            image: true,
                            profile: { select: { displayName: true, city: true } },
                        },
                    },
                },
            }),
            prisma.listing.count({ where }),
        ]);

        // Mark promoted listings
        const enrichedListings = listings.map((l) => ({
            ...l,
            isPromoted: l.isPromoted && l.promotedUntil && new Date(l.promotedUntil) > new Date(),
        }));

        return NextResponse.json({
            listings: enrichedListings,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        console.error("Search listings error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateCommission } from "@/lib/commission";
import { ListingStatus } from "@prisma/client";
import { checkRateLimit, writeLimiter } from "@/lib/rate-limit";

// POST /api/orders — Create an order from a listing (Buy Now)
export async function POST(req: NextRequest) {
    try {
        // Rate limit write operations
        const rateLimited = await checkRateLimit(req, writeLimiter);
        if (rateLimited) return rateLimited;

        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { listingId } = await req.json();
        // Shipping cost is determined server-side, not client-controlled
        // TODO: Calculate from Shiprocket API when integration is live
        const shippingCost = 0;

        if (!listingId) {
            return NextResponse.json({ error: "listingId is required" }, { status: 400 });
        }

        // Fetch listing
        const listing = await prisma.listing.findUnique({
            where: { id: listingId },
            include: { seller: true },
        });

        if (!listing || listing.deletedAt) {
            return NextResponse.json({ error: "Listing not found" }, { status: 404 });
        }

        if (listing.status !== "ACTIVE") {
            return NextResponse.json({ error: "Listing is not available for purchase" }, { status: 400 });
        }

        // Can't buy your own listing
        if (listing.sellerId === session.user.id) {
            return NextResponse.json({ error: "Cannot purchase your own listing" }, { status: 400 });
        }

        // Atomic: check for duplicate + create order in a transaction
        const { order, breakdown: txBreakdown } = await prisma.$transaction(async (tx) => {
            // Check if listing already has a pending/active order (inside transaction)
            const existingOrder = await tx.order.findFirst({
                where: {
                    listingId,
                    status: {
                        notIn: ["CANCELLED", "REFUNDED"],
                    },
                },
            });

            if (existingOrder) {
                throw new Error("LISTING_ALREADY_ORDERED");
            }

            // Calculate commission
            const bd = await calculateCommission(listing.price, shippingCost);

            // Create order
            const newOrder = await tx.order.create({
                data: {
                    listingId,
                    buyerId: session.user.id,
                    sellerId: listing.sellerId,
                    itemPrice: listing.price,
                    buyerCommission: bd.buyerCommission,
                    sellerCommission: bd.sellerCommission,
                    shippingCost: bd.shippingCost,
                    gstAmount: bd.gstAmount,
                    totalAmount: bd.totalAmount,
                    sellerPayout: bd.sellerPayout,
                    status: "PENDING_PAYMENT",
                },
                include: {
                    listing: {
                        include: {
                            category: { select: { name: true } },
                            images: { orderBy: { position: "asc" }, take: 1 },
                        },
                    },
                    buyer: { select: { id: true, email: true, profile: { select: { displayName: true } } } },
                    seller: { select: { id: true, email: true, profile: { select: { displayName: true } } } },
                },
            });

            // Create initial status history
            await tx.orderStatusHistory.create({
                data: {
                    orderId: newOrder.id,
                    status: "PENDING_PAYMENT",
                    changedBy: "system",
                    notes: "Order created",
                },
            });

            // Reserve the listing
            await tx.listing.update({
                where: { id: listingId },
                data: { status: ListingStatus.RESERVED },
            });

            return { order: newOrder, breakdown: bd };
        });

        // In production: create Razorpay order here
        // For development, simulate payment capture
        const razorpayMock = {
            razorpayOrderId: `order_mock_${order.id.slice(0, 8)}`,
            amount: txBreakdown.totalAmount,
            currency: "INR",
            notes: { orderId: order.id },
        };

        return NextResponse.json({
            order,
            payment: razorpayMock,
            breakdown: txBreakdown,
        }, { status: 201 });
    } catch (error: any) {
        if (error?.message === "LISTING_ALREADY_ORDERED") {
            return NextResponse.json({ error: "This item already has an active order" }, { status: 400 });
        }
        console.error("Create order error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

// GET /api/orders — List user's orders (as buyer or seller)
export async function GET(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const role = req.nextUrl.searchParams.get("role") || "buyer"; // buyer | seller
        const page = Number(req.nextUrl.searchParams.get("page")) || 1;
        const limit = Math.min(Number(req.nextUrl.searchParams.get("limit")) || 20, 50);

        const where: any = role === "seller"
            ? { sellerId: session.user.id }
            : { buyerId: session.user.id };

        const skip = (page - 1) * limit;

        const [orders, total] = await Promise.all([
            prisma.order.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip,
                take: limit,
                include: {
                    listing: {
                        include: {
                            category: { select: { name: true } },
                            images: { orderBy: { position: "asc" }, take: 1 },
                        },
                    },
                    buyer: { select: { id: true, email: true, profile: { select: { displayName: true } } } },
                    seller: { select: { id: true, email: true, profile: { select: { displayName: true } } } },
                    payment: true,
                },
            }),
            prisma.order.count({ where }),
        ]);

        return NextResponse.json({
            orders,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        console.error("List orders error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

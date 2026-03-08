import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createShipment } from "@/lib/shiprocket";
import { notifyOrderShipped } from "@/lib/notifications";
import { getConfig } from "@/lib/config";

// POST /api/shipping/create-shipment — Create shipment for a paid order
export async function POST(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const orderId = body.orderId;

        // Read defaults from admin config
        const defaultWeight = await getConfig("package_default_weight", 0.5);
        const defaultLength = await getConfig("package_default_length", 20);
        const defaultWidth = await getConfig("package_default_width", 15);
        const defaultHeight = await getConfig("package_default_height", 10);

        const weight = body.weight ?? defaultWeight;
        const length = body.length ?? defaultLength;
        const width = body.width ?? defaultWidth;
        const height = body.height ?? defaultHeight;

        if (!orderId) {
            return NextResponse.json({ error: "orderId is required" }, { status: 400 });
        }

        // Validate package dimensions (limits from admin config)
        const maxWeight = await getConfig("package_max_weight", 500);
        const maxDim = await getConfig("package_max_dimension", 300);

        if (typeof weight !== "number" || weight < 0.01 || weight > maxWeight) {
            return NextResponse.json({ error: `weight must be between 0.01 and ${maxWeight} kg` }, { status: 400 });
        }
        if (typeof length !== "number" || length < 1 || length > maxDim) {
            return NextResponse.json({ error: `length must be between 1 and ${maxDim} cm` }, { status: 400 });
        }
        if (typeof width !== "number" || width < 1 || width > maxDim) {
            return NextResponse.json({ error: `width must be between 1 and ${maxDim} cm` }, { status: 400 });
        }
        if (typeof height !== "number" || height < 1 || height > maxDim) {
            return NextResponse.json({ error: `height must be between 1 and ${maxDim} cm` }, { status: 400 });
        }

        // Fetch order with relations
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: {
                listing: true,
                buyer: {
                    select: {
                        email: true, phone: true,
                        profile: { select: { displayName: true, city: true, state: true, pincode: true } },
                    },
                },
                seller: {
                    select: {
                        email: true, phone: true,
                        profile: { select: { displayName: true, city: true, state: true, pincode: true } },
                    },
                },
                shipment: true,
            },
        });

        if (!order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        // Only seller can create shipment
        if (order.sellerId !== session.user.id) {
            return NextResponse.json({ error: "Only the seller can create a shipment" }, { status: 403 });
        }

        // Must be in PAID_PENDING_SHIPMENT status
        if (order.status !== "PAID_PENDING_SHIPMENT") {
            return NextResponse.json(
                { error: `Order must be in PAID_PENDING_SHIPMENT status. Current: ${order.status}` },
                { status: 400 }
            );
        }

        // Don't duplicate shipment
        if (order.shipment) {
            return NextResponse.json({ error: "Shipment already exists for this order" }, { status: 400 });
        }

        // Create shipment via Shiprocket
        const result = await createShipment({
            orderId: order.id,
            orderNumber: order.id.slice(0, 12),
            pickupPostcode: order.seller.profile?.pincode || order.listing.pincode,
            deliveryPostcode: order.buyer.profile?.pincode || "",
            weight,
            length,
            width,
            height,
            sellerName: order.seller.profile?.displayName || "Seller",
            sellerPhone: order.seller.phone || "",
            sellerAddress: order.seller.profile?.city || order.listing.city,
            sellerCity: order.seller.profile?.city || order.listing.city,
            sellerState: order.seller.profile?.state || order.listing.state || "",
            sellerPincode: order.seller.profile?.pincode || order.listing.pincode,
            buyerName: order.buyer.profile?.displayName || "Buyer",
            buyerPhone: order.buyer.phone || "",
            buyerAddress: order.buyer.profile?.city || "",
            buyerCity: order.buyer.profile?.city || "",
            buyerState: order.buyer.profile?.state || "",
            buyerPincode: order.buyer.profile?.pincode || "",
            itemName: order.listing.title,
            itemPrice: order.itemPrice / 100, // Convert paise to rupees for Shiprocket
            quantity: 1,
        });

        // Save shipment to DB
        const shipment = await prisma.shipment.create({
            data: {
                orderId: order.id,
                shiprocketOrderId: result.shiprocketOrderId,
                shiprocketShipmentId: result.shiprocketShipmentId,
                courierName: result.courierName,
                awbCode: result.awbCode,
                estimatedDeliveryDate: result.estimatedDeliveryDate ? new Date(result.estimatedDeliveryDate) : null,
                trackingStatus: "PENDING",
                weight,
                length,
                width,
                height,
            },
        });

        // Update order status
        await prisma.order.update({
            where: { id: orderId },
            data: { status: "SHIPPED" },
        });

        await prisma.orderStatusHistory.create({
            data: {
                orderId,
                status: "SHIPPED",
                changedBy: session.user.id,
                notes: `Shipment created. Courier: ${result.courierName}, AWB: ${result.awbCode}`,
            },
        });

        // Send shipped notification to buyer
        notifyOrderShipped(
            orderId,
            order.buyerId,
            result.courierName || "Courier",
            result.awbCode || ""
        ).catch((err) => console.error("Shipped notification error:", err));

        // Record initial shipment event
        await prisma.shipmentEvent.create({
            data: {
                shipmentId: shipment.id,
                status: "Shipment Created",
                description: `Order shipped via ${result.courierName}`,
                eventTime: new Date(),
            },
        });

        return NextResponse.json({
            shipment,
            tracking: {
                courierName: result.courierName,
                awbCode: result.awbCode,
                estimatedDelivery: result.estimatedDeliveryDate,
            },
        }, { status: 201 });
    } catch (error) {
        console.error("Create shipment error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

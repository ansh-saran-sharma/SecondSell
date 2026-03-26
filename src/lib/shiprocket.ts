/**
 * Shiprocket API Client
 *
 * Handles: authentication, order creation, courier assignment,
 * label generation, tracking, and webhook processing.
 *
 * In DEVELOPMENT mode: all calls are mocked and return realistic
 * simulated data so the app works without Shiprocket credentials.
 *
 * In PRODUCTION: set SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD
 * environment variables to enable real API calls.
 */

const SHIPROCKET_BASE_URL = "https://apiv2.shiprocket.in/v1/external";
const IS_DEV = !process.env.SHIPROCKET_EMAIL || !process.env.SHIPROCKET_PASSWORD;

let cachedToken: { token: string; expiresAt: number } | null = null;

// ============================================================
// Authentication
// ============================================================

async function getAuthToken(): Promise<string> {
    if (IS_DEV) return "mock_shiprocket_token";

    // Return cached token if still valid
    if (cachedToken && Date.now() < cachedToken.expiresAt) {
        return cachedToken.token;
    }

    const res = await fetch(`${SHIPROCKET_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            email: process.env.SHIPROCKET_EMAIL,
            password: process.env.SHIPROCKET_PASSWORD,
        }),
    });

    if (!res.ok) {
        throw new Error(`Shiprocket auth failed: ${res.status}`);
    }

    const data = await res.json();
    cachedToken = {
        token: data.token,
        expiresAt: Date.now() + 9 * 24 * 60 * 60 * 1000, // 9 days (token valid for 10)
    };

    return data.token;
}

async function shiprocketFetch(
    endpoint: string,
    options: RequestInit = {}
): Promise<any> {
    const token = await getAuthToken();

    const res = await fetch(`${SHIPROCKET_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...options.headers,
        },
    });

    if (!res.ok) {
        const error = await res.text();
        throw new Error(`Shiprocket API error (${res.status}): ${error}`);
    }

    return res.json();
}

// ============================================================
// Types
// ============================================================

export interface CreateShipmentInput {
    orderId: string;
    orderNumber: string;
    pickupPostcode: string;
    deliveryPostcode: string;
    weight: number;       // kg
    length: number;       // cm
    width: number;        // cm
    height: number;       // cm
    // Seller (pickup)
    sellerName: string;
    sellerPhone: string;
    sellerAddress: string;
    sellerCity: string;
    sellerState: string;
    sellerPincode: string;
    // Buyer (delivery)
    buyerName: string;
    buyerPhone: string;
    buyerAddress: string;
    buyerCity: string;
    buyerState: string;
    buyerPincode: string;
    // Item
    itemName: string;
    itemPrice: number;    // in rupees
    quantity: number;
}

export interface ShipmentResult {
    shiprocketOrderId: string;
    shiprocketShipmentId: string;
    courierName: string;
    awbCode: string;
    estimatedDeliveryDate: string | null;
}

export interface TrackingResult {
    currentStatus: string;
    shipmentStatus: string;
    estimatedDelivery: string | null;
    activities: {
        status: string;
        location: string;
        description: string;
        date: string;
    }[];
}

// ============================================================
// Create Shiprocket Order + Assign Courier
// ============================================================

export async function createShipment(input: CreateShipmentInput): Promise<ShipmentResult> {
    if (IS_DEV) {
        // Return mock data in development
        return {
            shiprocketOrderId: `SR_${input.orderId.slice(0, 8)}`,
            shiprocketShipmentId: `SH_${Date.now().toString(36)}`,
            courierName: "Delhivery Surface",
            awbCode: `AWB${Math.random().toString(36).slice(2, 12).toUpperCase()}`,
            estimatedDeliveryDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        };
    }

    // 1. Create order on Shiprocket
    const orderRes = await shiprocketFetch("/orders/create/adhoc", {
        method: "POST",
        body: JSON.stringify({
            order_id: input.orderNumber,
            order_date: new Date().toISOString().split("T")[0],
            pickup_location: "Primary",
            billing_customer_name: input.buyerName,
            billing_last_name: "",
            billing_address: input.buyerAddress,
            billing_city: input.buyerCity,
            billing_pincode: input.buyerPincode,
            billing_state: input.buyerState,
            billing_country: "India",
            billing_email: "",
            billing_phone: input.buyerPhone,
            shipping_is_billing: true,
            order_items: [
                {
                    name: input.itemName,
                    sku: input.orderId,
                    units: input.quantity,
                    selling_price: input.itemPrice,
                },
            ],
            payment_method: "Prepaid",
            sub_total: input.itemPrice,
            length: input.length,
            breadth: input.width,
            height: input.height,
            weight: input.weight,
        }),
    });

    const shiprocketOrderId = String(orderRes.order_id);
    const shiprocketShipmentId = String(orderRes.shipment_id);

    // 2. Get available couriers
    let courierName = "Shiprocket Recommended";
    let awbCode = "";
    let estimatedDeliveryDate: string | null = null;

    try {
        const couriers = await shiprocketFetch(
            `/courier/serviceability/?pickup_postcode=${input.pickupPostcode}&delivery_postcode=${input.deliveryPostcode}&weight=${input.weight}&cod=0`
        );

        if (couriers?.data?.available_courier_companies?.length > 0) {
            // Pick the cheapest recommended courier
            const recommended = couriers.data.available_courier_companies[0];
            courierName = recommended.courier_name;
            estimatedDeliveryDate = recommended.etd || null;

            // 3. Assign courier
            const assignRes = await shiprocketFetch("/courier/assign/awb", {
                method: "POST",
                body: JSON.stringify({
                    shipment_id: shiprocketShipmentId,
                    courier_id: recommended.courier_company_id,
                }),
            });

            awbCode = assignRes?.response?.data?.awb_code || "";
        }
    } catch (e) {
        console.warn("Courier assignment failed, order created without assignment:", e);
    }

    return {
        shiprocketOrderId,
        shiprocketShipmentId,
        courierName,
        awbCode,
        estimatedDeliveryDate,
    };
}

// ============================================================
// Get Tracking Info
// ============================================================

export async function getTracking(awbCode: string): Promise<TrackingResult> {
    if (IS_DEV) {
        return {
            currentStatus: "In Transit",
            shipmentStatus: "IN_TRANSIT",
            estimatedDelivery: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
            activities: [
                {
                    status: "In Transit",
                    location: "Mumbai Hub",
                    description: "Package in transit to destination city",
                    date: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
                },
                {
                    status: "Picked Up",
                    location: "Seller Location",
                    description: "Package picked up by courier",
                    date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
                },
                {
                    status: "Order Created",
                    location: "",
                    description: "Shipment order created",
                    date: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(),
                },
            ],
        };
    }

    const data = await shiprocketFetch(`/courier/track/awb/${awbCode}`);
    const tracking = data?.tracking_data;

    return {
        currentStatus: tracking?.shipment_track?.[0]?.current_status || "Unknown",
        shipmentStatus: mapShiprocketStatus(tracking?.shipment_status || 0),
        estimatedDelivery: tracking?.etd || null,
        activities: (tracking?.shipment_track_activities || []).map((a: any) => ({
            status: a["sr-status-label"] || a.activity,
            location: a.location || "",
            description: a.activity || "",
            date: a.date || "",
        })),
    };
}

// ============================================================
// Generate/Fetch Shipping Label
// ============================================================

export async function getShippingLabel(shiprocketShipmentId: string): Promise<string> {
    if (IS_DEV) {
        return `https://example.com/mock-label-${shiprocketShipmentId}.pdf`;
    }

    const data = await shiprocketFetch("/courier/generate/label", {
        method: "POST",
        body: JSON.stringify({
            shipment_id: [shiprocketShipmentId],
        }),
    });

    return data?.label_url || "";
}

// ============================================================
// Process Webhook Event
// ============================================================

export interface ShiprocketWebhookPayload {
    order_id: string;
    awb: string;
    current_status: string;
    current_status_id: number;
    shipment_status: string;
    shipment_status_id: number;
    scans: {
        location: string;
        date: string;
        activity: string;
        status: string;
    }[];
    etd: string | null;
}

export function mapShiprocketStatus(statusId: number | string): string {
    const id = Number(statusId);
    if (id <= 1) return "PENDING";
    if (id === 2 || id === 6) return "PICKED_UP";
    if (id >= 3 && id <= 5) return "IN_TRANSIT";
    if (id === 7) return "DELIVERED";
    if (id === 8) return "FAILED";
    if (id >= 9) return "RETURNED";
    return "IN_TRANSIT";
}

// ============================================================
// Check if auto-release should happen (configurable, default 7 days)
// ============================================================

import { getConfig } from "@/lib/config";

export async function shouldAutoRelease(deliveredAt: Date): Promise<boolean> {
    const autoReleaseHours = await getConfig("escrow_auto_release_hours", 168);
    const releaseAt = new Date(deliveredAt.getTime() + autoReleaseHours * 60 * 60 * 1000);
    return new Date() >= releaseAt;
}

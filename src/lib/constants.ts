// ============================================================
// Application Constants
// ============================================================

export const APP_NAME = "SecondSell";
export const APP_DESCRIPTION = "India's marketplace for pre-owned goods. Buy and sell second-hand items safely with escrow protection.";
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

// ============================================================
// Category Icons (Lucide icon names)
// ============================================================

export const CATEGORY_ICONS: Record<string, string> = {
    electronics: "Smartphone",
    "furniture-home": "Sofa",
    "clothing-accessories": "Shirt",
    "books-stationery-media": "BookOpen",
    "sports-outdoors": "Dumbbell",
    "toys-games": "Gamepad2",
    "vehicles-parts": "Car",
    "collectibles-antiques": "Crown",
    "musical-instruments": "Music",
    others: "Package",
};

// ============================================================
// Image Constraints
// ============================================================

export const IMAGE_CONFIG = {
    maxFileSize: 10 * 1024 * 1024, // 10MB
    maxFiles: 10,
    minFiles: 1,
    acceptedTypes: ["image/jpeg", "image/png", "image/webp"],
    maxDimension: 2048,      // max px for storage
    aiMaxDimension: 1024,    // max px for AI API
    thumbnailSize: 400,
} as const;

// ============================================================
// Order Status Flow
// ============================================================

export const ORDER_STATUS_FLOW = [
    "PENDING_PAYMENT",
    "PAID_PENDING_SHIPMENT",
    "SHIPPED",
    "IN_TRANSIT",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
    "BUYER_CONFIRMED",
    "ESCROW_RELEASED",
] as const;

// ============================================================
// Notification Types
// ============================================================

export const NOTIFICATION_TYPES = {
    LISTING_LIVE: "listing_live",
    ITEM_SOLD: "item_sold",
    PAYMENT_RECEIVED: "payment_received",
    SHIPPING_LABEL_READY: "shipping_label_ready",
    SHIPMENT_PICKED_UP: "shipment_picked_up",
    SHIPMENT_IN_TRANSIT: "shipment_in_transit",
    OUT_FOR_DELIVERY: "out_for_delivery",
    DELIVERED: "delivered",
    ESCROW_RELEASED: "escrow_released",
    DISPUTE_OPENED: "dispute_opened",
    DISPUTE_UPDATED: "dispute_updated",
    DISPUTE_RESOLVED: "dispute_resolved",
    PROMOTION_EXPIRING: "promotion_expiring",
    PROMOTION_ACTIVATED: "promotion_activated",
} as const;

// ============================================================
// Notification Channel Matrix
// ============================================================

export const NOTIFICATION_CHANNELS: Record<string, { push: boolean; email: boolean; sms: boolean }> = {
    listing_live: { push: true, email: true, sms: false },
    item_sold: { push: true, email: true, sms: true },
    payment_received: { push: true, email: true, sms: true },
    shipping_label_ready: { push: true, email: true, sms: false },
    shipment_picked_up: { push: true, email: false, sms: true },
    shipment_in_transit: { push: true, email: false, sms: false },
    out_for_delivery: { push: true, email: false, sms: true },
    delivered: { push: true, email: true, sms: true },
    escrow_released: { push: true, email: true, sms: true },
    dispute_opened: { push: true, email: true, sms: true },
    dispute_updated: { push: true, email: true, sms: false },
    dispute_resolved: { push: true, email: true, sms: true },
    promotion_expiring: { push: true, email: true, sms: false },
    promotion_activated: { push: true, email: true, sms: false },
};

// ============================================================
// Indian States (for location selectors)
// ============================================================

export const INDIAN_STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
    "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand",
    "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
    "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
    "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
    "Uttar Pradesh", "Uttarakhand", "West Bengal",
    "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu",
    "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
] as const;

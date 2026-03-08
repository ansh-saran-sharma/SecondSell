/**
 * Commission & GST Calculation Engine
 *
 * All amounts are in PAISE (₹1 = 100 paise).
 *
 * Formula:
 *   commission = itemPrice × commissionRate
 *   gst        = commission × gstRate
 *   sellerPayout = itemPrice − commission − gst
 *   buyerTotal   = itemPrice + shippingCost
 */

import { getConfig } from "@/lib/config";

export interface CommissionBreakdown {
    itemPrice: number;          // listing price in paise
    shippingCost: number;       // shipping cost in paise
    sellerCommission: number;   // platform commission charged to seller
    buyerCommission: number;    // platform commission charged to buyer (usually 0)
    gstAmount: number;          // 18% GST on total commission
    totalAmount: number;        // total charged to buyer (itemPrice + buyerCommission + shipping)
    sellerPayout: number;       // seller receives (itemPrice - sellerCommission - gst)
}

export async function calculateCommission(
    itemPrice: number,
    shippingCost: number = 0,
    sellerCommissionRate?: number,
    buyerCommissionRate?: number
): Promise<CommissionBreakdown> {
    // Read rates from admin-configurable DB settings (with hardcoded fallbacks)
    const effectiveSellerRate = sellerCommissionRate ?? await getConfig("seller_commission_rate", 0.05);
    const effectiveBuyerRate = buyerCommissionRate ?? await getConfig("buyer_commission_rate", 0);
    const gstRate = await getConfig("gst_rate", 0.18);

    const sellerCommission = Math.round(itemPrice * effectiveSellerRate);
    const buyerCommission = Math.round(itemPrice * effectiveBuyerRate);
    const totalCommission = sellerCommission + buyerCommission;
    const gstAmount = Math.round(totalCommission * gstRate);

    const totalAmount = itemPrice + buyerCommission + shippingCost;
    const sellerPayout = itemPrice - sellerCommission - gstAmount;

    return {
        itemPrice,
        shippingCost,
        sellerCommission,
        buyerCommission,
        gstAmount,
        totalAmount,
        sellerPayout,
    };
}

/**
 * Format paise to display INR string
 */
export function formatPaise(paise: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(paise / 100);
}

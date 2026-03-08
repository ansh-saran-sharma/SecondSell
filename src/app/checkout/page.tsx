"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import {
    Shield,
    CreditCard,
    Package,
    MapPin,
    ArrowLeft,
    Loader2,
    IndianRupee,
    CheckCircle,
    AlertTriangle,
} from "lucide-react";

function formatPrice(paise: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(paise / 100);
}

const conditionLabels: Record<string, string> = {
    LIKE_NEW: "Like New",
    GOOD: "Good",
    FAIR: "Fair",
    POOR: "Poor",
};

export default function CheckoutPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const listingId = searchParams.get("listing");
    const { isAuthenticated, isLoading: authLoading } = useAuth();

    const [listing, setListing] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!authLoading && !isAuthenticated) {
            router.push(`/login?callbackUrl=/checkout?listing=${listingId}`);
        }
    }, [authLoading, isAuthenticated, router, listingId]);

    useEffect(() => {
        if (!listingId) return;
        fetch(`/api/listings/${listingId}`)
            .then((res) => res.json())
            .then(setListing)
            .catch(() => setError("Failed to load listing"))
            .finally(() => setIsLoading(false));
    }, [listingId]);

    const handleBuyNow = async () => {
        if (!listingId) return;
        setIsProcessing(true);
        setError("");

        try {
            const res = await fetch("/api/orders", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    listingId,
                    shippingCost: 0, // Will be calculated by Shiprocket in Phase 6
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                setError(data.error || "Failed to create order");
                return;
            }

            // In production: open Razorpay checkout modal here
            // For dev: simulate payment → redirect to confirmation
            // Simulate payment capture
            await fetch("/api/payments/webhook", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    event: "payment.captured",
                    payload: {
                        payment: {
                            entity: {
                                id: `pay_mock_${Date.now()}`,
                                order_id: data.payment.razorpayOrderId,
                                amount: data.payment.amount,
                                currency: "INR",
                                method: "upi",
                                notes: { orderId: data.order.id },
                            },
                        },
                    },
                }),
            });

            router.push(`/order-confirmation?orderId=${data.order.id}`);
        } catch {
            setError("Something went wrong. Please try again.");
        } finally {
            setIsProcessing(false);
        }
    };

    if (authLoading || isLoading) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!listing || error) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center">
                <div className="text-center">
                    <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
                    <h2 className="text-lg font-semibold mb-2">Cannot load listing</h2>
                    <p className="text-sm text-muted-foreground mb-4">{error || "Listing not found"}</p>
                    <Link href="/browse" className="text-primary font-medium hover:underline">
                        Back to Browse
                    </Link>
                </div>
            </div>
        );
    }

    // Mock commission calculation (matches server-side)
    const itemPrice = listing.price;
    const shippingCost = 0;
    const sellerCommission = Math.round(itemPrice * 0.05);
    const gst = Math.round(sellerCommission * 0.18);
    const totalAmount = itemPrice + shippingCost;

    return (
        <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950/50">
            <div className="max-w-4xl mx-auto px-4 py-8 lg:py-12">
                <button onClick={() => router.back()} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
                    <ArrowLeft className="w-4 h-4" /> Back
                </button>

                <h1 className="text-2xl font-bold mb-8">Checkout</h1>

                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                    {/* Left: Item Summary */}
                    <div className="lg:col-span-3 space-y-4">
                        <div className="rounded-2xl border bg-card p-6">
                            <h2 className="font-semibold mb-4 flex items-center gap-2">
                                <Package className="w-5 h-5" /> Item Summary
                            </h2>
                            <div className="flex gap-4">
                                <div className="w-24 h-24 rounded-xl overflow-hidden bg-muted shrink-0">
                                    {listing.images?.[0] ? (
                                        <img src={listing.images[0].url} alt={listing.title} className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <Package className="w-8 h-8 text-muted-foreground" />
                                        </div>
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="font-semibold line-clamp-2">{listing.title}</h3>
                                    <p className="text-sm text-muted-foreground mt-1">
                                        {conditionLabels[listing.condition] || listing.condition} · {listing.category?.name}
                                    </p>
                                    <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                                        <MapPin className="w-3 h-3" /> {listing.city}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Trust badges */}
                        <div className="rounded-2xl border bg-card p-6">
                            <h2 className="font-semibold mb-4 flex items-center gap-2">
                                <Shield className="w-5 h-5 text-emerald-500" /> Purchase Protection
                            </h2>
                            <div className="space-y-3">
                                {[
                                    { icon: Shield, text: "Payment held in escrow until you confirm receipt" },
                                    { icon: CheckCircle, text: "48-hour inspection window after delivery" },
                                    { icon: CreditCard, text: "Full refund if item not as described" },
                                ].map((item) => (
                                    <div key={item.text} className="flex items-start gap-3">
                                        <item.icon className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                                        <span className="text-sm text-muted-foreground">{item.text}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Right: Price breakdown */}
                    <div className="lg:col-span-2">
                        <div className="rounded-2xl border bg-card p-6 space-y-4 sticky top-24">
                            <h2 className="font-semibold flex items-center gap-2">
                                <IndianRupee className="w-5 h-5" /> Price Breakdown
                            </h2>

                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Item Price</span>
                                    <span className="font-medium">{formatPrice(itemPrice)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Shipping</span>
                                    <span className="font-medium text-emerald-600">
                                        {shippingCost > 0 ? formatPrice(shippingCost) : "Free"}
                                    </span>
                                </div>
                                <div className="border-t pt-2 mt-2" />
                                <div className="flex justify-between text-base font-bold">
                                    <span>Total</span>
                                    <span className="text-primary">{formatPrice(totalAmount)}</span>
                                </div>
                            </div>

                            <div className="text-[11px] text-muted-foreground bg-muted/50 rounded-lg p-3">
                                Platform commission ({formatPrice(sellerCommission)} + {formatPrice(gst)} GST) is deducted from the seller&rsquo;s payout. You pay only the listed price.
                            </div>

                            <button
                                onClick={handleBuyNow}
                                disabled={isProcessing}
                                className="w-full py-3 bg-gradient-primary text-white font-semibold rounded-xl shadow-lg shadow-orange-500/25 hover:shadow-xl hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                {isProcessing ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Processing…
                                    </>
                                ) : (
                                    <>
                                        <CreditCard className="w-4 h-4" />
                                        Pay {formatPrice(totalAmount)}
                                    </>
                                )}
                            </button>

                            {error && (
                                <p className="text-sm text-red-500 text-center">{error}</p>
                            )}

                            <p className="text-[10px] text-center text-muted-foreground">
                                By purchasing, you agree to SecondSell&rsquo;s Terms of Service and Refund Policy.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

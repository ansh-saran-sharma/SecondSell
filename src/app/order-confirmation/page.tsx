"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
    CheckCircle2,
    Package,
    ArrowRight,
    Loader2,
    ShoppingBag,
    MapPin,
} from "lucide-react";

function formatPrice(paise: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(paise / 100);
}

export default function OrderConfirmationPage() {
    const searchParams = useSearchParams();
    const orderId = searchParams.get("orderId");
    const [order, setOrder] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!orderId) return;
        fetch(`/api/orders/${orderId}`)
            .then((res) => res.json())
            .then(setOrder)
            .catch(() => { })
            .finally(() => setIsLoading(false));
    }, [orderId]);

    if (isLoading) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950/50 flex items-center justify-center px-4">
            <div className="max-w-lg w-full text-center py-12">
                {/* Success animation */}
                <div className="w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mx-auto mb-6 animate-bounce-in">
                    <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                </div>

                <h1 className="text-2xl font-bold mb-2">Order Confirmed!</h1>
                <p className="text-muted-foreground mb-6">
                    Your payment is held securely in escrow until you confirm delivery.
                </p>

                {order && (
                    <div className="rounded-2xl border bg-card p-6 text-left mb-6">
                        <div className="flex gap-4 mb-4">
                            <div className="w-16 h-16 rounded-xl overflow-hidden bg-muted shrink-0">
                                {order.listing?.images?.[0] ? (
                                    <img src={order.listing.images[0].url} alt={order.listing.title} className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                        <Package className="w-6 h-6 text-muted-foreground" />
                                    </div>
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                <h3 className="font-semibold text-sm line-clamp-2">{order.listing?.title}</h3>
                                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                                    <MapPin className="w-3 h-3" /> {order.listing?.city}
                                </p>
                            </div>
                        </div>

                        <div className="space-y-2 text-sm border-t pt-4">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Order ID</span>
                                <span className="font-mono text-xs">{order.id?.slice(0, 12)}…</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Status</span>
                                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 text-xs font-medium">
                                    {order.status?.replace(/_/g, " ")}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Amount Paid</span>
                                <span className="font-bold text-primary">{formatPrice(order.totalAmount || 0)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Seller</span>
                                <span className="text-xs">{order.seller?.profile?.displayName || order.seller?.email}</span>
                            </div>
                        </div>
                    </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <Link
                        href="/dashboard/orders"
                        className="inline-flex items-center justify-center gap-2 px-6 h-10 bg-gradient-primary text-white font-semibold rounded-xl shadow-md"
                    >
                        <ShoppingBag className="w-4 h-4" /> View My Orders
                    </Link>
                    <Link
                        href="/browse"
                        className="inline-flex items-center justify-center gap-2 px-6 h-10 border font-semibold rounded-xl hover:bg-accent transition-colors"
                    >
                        Continue Shopping <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>
            </div>
        </div>
    );
}

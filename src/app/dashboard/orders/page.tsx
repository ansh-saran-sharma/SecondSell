"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import {
    ShoppingBag,
    Package,
    Loader2,
    MapPin,
    ChevronRight,
    Eye,
    CheckCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface OrderItem {
    id: string;
    status: string;
    totalAmount: number;
    itemPrice: number;
    sellerCommission: number;
    sellerPayout: number;
    createdAt: string;
    listing: {
        id: string;
        title: string;
        city: string;
        category: { name: string };
        images: { url: string }[];
    };
    buyer: { id: string; email: string; profile: { displayName: string | null } | null };
    seller: { id: string; email: string; profile: { displayName: string | null } | null };
}

function formatPrice(paise: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(paise / 100);
}

const statusConfig: Record<string, { label: string; color: string }> = {
    PENDING_PAYMENT: { label: "Pending Payment", color: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" },
    PAID_PENDING_SHIPMENT: { label: "Paid · Awaiting Shipment", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
    SHIPPED: { label: "Shipped", color: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400" },
    IN_TRANSIT: { label: "In Transit", color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400" },
    OUT_FOR_DELIVERY: { label: "Out for Delivery", color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400" },
    DELIVERED: { label: "Delivered", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
    BUYER_CONFIRMED: { label: "Confirmed", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
    ESCROW_RELEASED: { label: "Escrow Released", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
    CANCELLED: { label: "Cancelled", color: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400" },
    REFUNDED: { label: "Refunded", color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
    DISPUTED: { label: "Disputed", color: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" },
};

export default function OrdersDashboardPage() {
    const { user, isAuthenticated, isLoading: authLoading } = useAuth();
    const router = useRouter();
    const [role, setRole] = useState<"buyer" | "seller">("buyer");
    const [orders, setOrders] = useState<OrderItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [total, setTotal] = useState(0);

    useEffect(() => {
        if (!authLoading && !isAuthenticated) router.push("/login");
    }, [authLoading, isAuthenticated, router]);

    useEffect(() => {
        if (!isAuthenticated) return;
        setIsLoading(true);
        fetch(`/api/orders?role=${role}`)
            .then((res) => res.json())
            .then((data) => {
                setOrders(data.orders || []);
                setTotal(data.pagination?.total || 0);
            })
            .catch(() => { })
            .finally(() => setIsLoading(false));
    }, [isAuthenticated, role]);

    if (authLoading) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950/50">
            <div className="max-w-5xl mx-auto px-4 py-8 lg:py-12">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                        <ShoppingBag className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold">My Orders</h1>
                        <p className="text-sm text-muted-foreground">{total} orders</p>
                    </div>
                </div>

                {/* Role toggle */}
                <div className="flex gap-1 p-1 rounded-xl bg-muted w-fit mb-6">
                    {(["buyer", "seller"] as const).map((r) => (
                        <button
                            key={r}
                            onClick={() => setRole(r)}
                            className={cn(
                                "px-4 py-2 rounded-lg text-sm font-medium transition-all",
                                role === r
                                    ? "bg-background shadow-sm text-foreground"
                                    : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            {r === "buyer" ? "Purchases" : "Sales"}
                        </button>
                    ))}
                </div>

                {isLoading ? (
                    <div className="flex items-center justify-center py-20">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                ) : orders.length === 0 ? (
                    <div className="text-center py-20 rounded-2xl border bg-card">
                        <ShoppingBag className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold mb-1">
                            No {role === "buyer" ? "purchases" : "sales"} yet
                        </h3>
                        <p className="text-sm text-muted-foreground mb-4">
                            {role === "buyer"
                                ? "Items you buy will appear here"
                                : "Items you sell will appear here"}
                        </p>
                        <Link
                            href={role === "buyer" ? "/browse" : "/sell"}
                            className="inline-flex items-center px-5 h-10 bg-gradient-primary text-white font-semibold rounded-xl shadow-md"
                        >
                            {role === "buyer" ? "Start Browsing" : "Sell an Item"}
                        </Link>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {orders.map((order) => {
                            const status = statusConfig[order.status] || { label: order.status, color: "bg-muted" };
                            const isBuyer = role === "buyer";
                            const otherParty = isBuyer ? order.seller : order.buyer;
                            const displayAmount = isBuyer ? order.totalAmount : order.sellerPayout;

                            return (
                                <Link
                                    key={order.id}
                                    href={`/dashboard/orders/${order.id}`}
                                    className="flex items-center gap-4 p-4 rounded-2xl border bg-card hover:shadow-md hover:border-primary/20 transition-all group"
                                >
                                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-muted shrink-0">
                                        {order.listing.images[0] ? (
                                            <img src={order.listing.images[0].url} alt={order.listing.title} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center">
                                                <Package className="w-6 h-6 text-muted-foreground" />
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <h3 className="font-semibold text-sm line-clamp-1 group-hover:text-primary transition-colors">
                                            {order.listing.title}
                                        </h3>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className={cn("px-2 py-0.5 text-[10px] font-semibold rounded-full", status.color)}>
                                                {status.label}
                                            </span>
                                            <span className="text-[11px] text-muted-foreground">
                                                {isBuyer ? "from" : "to"} {otherParty?.profile?.displayName || otherParty?.email?.split("@")[0]}
                                            </span>
                                        </div>
                                        <p className="text-[11px] text-muted-foreground mt-1">
                                            {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                        </p>
                                    </div>

                                    <div className="text-right shrink-0">
                                        <p className="font-bold text-primary">{formatPrice(displayAmount)}</p>
                                        <p className="text-[10px] text-muted-foreground mt-0.5">
                                            {isBuyer ? "paid" : "payout"}
                                        </p>
                                    </div>

                                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

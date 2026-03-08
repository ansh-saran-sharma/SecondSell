"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import {
    ArrowLeft,
    Package,
    Loader2,
    MapPin,
    CheckCircle,
    Clock,
    Truck,
    Shield,
    CreditCard,
    AlertCircle,
    CircleDot,
    FileDown,
    Send,
    AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";

function formatPrice(paise: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(paise / 100);
}

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
    PENDING_PAYMENT: { label: "Pending Payment", color: "text-yellow-600", icon: Clock },
    PAID_PENDING_SHIPMENT: { label: "Paid · Awaiting Shipment", color: "text-blue-600", icon: CreditCard },
    SHIPPED: { label: "Shipped", color: "text-cyan-600", icon: Truck },
    IN_TRANSIT: { label: "In Transit", color: "text-indigo-600", icon: Truck },
    OUT_FOR_DELIVERY: { label: "Out for Delivery", color: "text-purple-600", icon: Truck },
    DELIVERED: { label: "Delivered", color: "text-emerald-600", icon: Package },
    BUYER_CONFIRMED: { label: "Buyer Confirmed", color: "text-green-600", icon: CheckCircle },
    ESCROW_RELEASED: { label: "Escrow Released", color: "text-green-600", icon: Shield },
    CANCELLED: { label: "Cancelled", color: "text-gray-500", icon: AlertCircle },
    REFUNDED: { label: "Refunded", color: "text-red-600", icon: AlertCircle },
    DISPUTED: { label: "Disputed", color: "text-orange-600", icon: AlertCircle },
};

export default function OrderDetailPage() {
    const params = useParams();
    const router = useRouter();
    const { user, isAuthenticated, isLoading: authLoading } = useAuth();
    const [order, setOrder] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isConfirming, setIsConfirming] = useState(false);
    const [isShipping, setIsShipping] = useState(false);
    const [shipmentTracking, setShipmentTracking] = useState<any>(null);
    const [packageDims, setPackageDims] = useState({ weight: 0.5, length: 20, width: 15, height: 10 });
    const [isDisputing, setIsDisputing] = useState(false);
    const [disputeReason, setDisputeReason] = useState("NOT_AS_DESCRIBED");
    const [disputeDesc, setDisputeDesc] = useState("");
    const [showDisputeForm, setShowDisputeForm] = useState(false);

    useEffect(() => {
        if (!authLoading && !isAuthenticated) router.push("/login");
    }, [authLoading, isAuthenticated, router]);

    useEffect(() => {
        if (!params.id || !isAuthenticated) return;
        fetch(`/api/orders/${params.id}`)
            .then((res) => res.json())
            .then((data) => {
                setOrder(data);
                // Fetch tracking if shipment exists
                if (data.shipment) {
                    fetch(`/api/shipping/${params.id}`)
                        .then((r) => r.json())
                        .then(setShipmentTracking)
                        .catch(() => { });
                }
            })
            .catch(() => { })
            .finally(() => setIsLoading(false));
    }, [params.id, isAuthenticated]);

    const handleConfirmDelivery = async () => {
        setIsConfirming(true);
        try {
            const res = await fetch(`/api/orders/${params.id}/confirm`, { method: "POST" });
            if (res.ok) {
                // Reload order
                const updated = await fetch(`/api/orders/${params.id}`).then((r) => r.json());
                setOrder(updated);
            }
        } catch {
        } finally {
            setIsConfirming(false);
        }
    };

    const handleCreateShipment = async () => {
        setIsShipping(true);
        try {
            const res = await fetch("/api/shipping/create-shipment", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orderId: params.id, ...packageDims }),
            });
            if (res.ok) {
                // Reload order
                const updated = await fetch(`/api/orders/${params.id}`).then((r) => r.json());
                setOrder(updated);
                // Fetch tracking
                const tracking = await fetch(`/api/shipping/${params.id}`).then((r) => r.json());
                setShipmentTracking(tracking);
            }
        } catch {
        } finally {
            setIsShipping(false);
        }
    };

    const handleDownloadLabel = async () => {
        const res = await fetch(`/api/shipping/${params.id}/label`, { method: "POST" });
        if (res.ok) {
            const data = await res.json();
            if (data.labelUrl) window.open(data.labelUrl, "_blank");
        }
    };

    if (authLoading || isLoading) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!order) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center">
                <div className="text-center">
                    <Package className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
                    <h2 className="text-lg font-semibold mb-2">Order not found</h2>
                    <Link href="/dashboard/orders" className="text-primary hover:underline text-sm">
                        Back to orders
                    </Link>
                </div>
            </div>
        );
    }

    const isBuyer = order.buyerId === user?.id;
    const isSeller = order.sellerId === user?.id;
    const status = statusConfig[order.status] || { label: order.status, color: "text-gray-600", icon: CircleDot };
    const StatusIcon = status.icon;

    return (
        <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950/50">
            <div className="max-w-4xl mx-auto px-4 py-8 lg:py-12">
                <button onClick={() => router.back()} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
                    <ArrowLeft className="w-4 h-4" /> Back to orders
                </button>

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-2xl font-bold">Order Details</h1>
                        <p className="text-sm text-muted-foreground font-mono">{order.id}</p>
                    </div>
                    <div className={cn("flex items-center gap-2 text-sm font-semibold", status.color)}>
                        <StatusIcon className="w-5 h-5" />
                        {status.label}
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Main content */}
                    <div className="lg:col-span-2 space-y-4">
                        {/* Item */}
                        <div className="rounded-2xl border bg-card p-6">
                            <h2 className="font-semibold mb-4">Item</h2>
                            <Link href={`/listing/${order.listing.id}`} className="flex gap-4 group">
                                <div className="w-20 h-20 rounded-xl overflow-hidden bg-muted shrink-0">
                                    {order.listing.images?.[0] ? (
                                        <img src={order.listing.images[0].url} alt={order.listing.title} className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <Package className="w-6 h-6 text-muted-foreground" />
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <h3 className="font-semibold text-sm group-hover:text-primary transition-colors">{order.listing.title}</h3>
                                    <p className="text-xs text-muted-foreground mt-1">{order.listing.category?.name}</p>
                                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                        <MapPin className="w-3 h-3" /> {order.listing.city}
                                    </p>
                                </div>
                            </Link>
                        </div>

                        {/* Status History */}
                        {order.statusHistory && order.statusHistory.length > 0 && (
                            <div className="rounded-2xl border bg-card p-6">
                                <h2 className="font-semibold mb-4">Timeline</h2>
                                <div className="space-y-4">
                                    {order.statusHistory.map((entry: any, idx: number) => {
                                        const s = statusConfig[entry.status] || { label: entry.status, color: "text-gray-600", icon: CircleDot };
                                        const EntryIcon = s.icon;
                                        return (
                                            <div key={entry.id} className="flex gap-3">
                                                <div className="relative">
                                                    <div className={cn("w-8 h-8 rounded-full flex items-center justify-center bg-muted", idx === 0 && "bg-primary/10")}>
                                                        <EntryIcon className={cn("w-4 h-4", idx === 0 ? "text-primary" : "text-muted-foreground")} />
                                                    </div>
                                                    {idx < order.statusHistory.length - 1 && (
                                                        <div className="absolute top-8 left-1/2 -translate-x-1/2 w-px h-6 bg-border" />
                                                    )}
                                                </div>
                                                <div>
                                                    <p className={cn("text-sm font-medium", idx === 0 ? "text-foreground" : "text-muted-foreground")}>
                                                        {s.label}
                                                    </p>
                                                    {entry.notes && <p className="text-xs text-muted-foreground mt-0.5">{entry.notes}</p>}
                                                    <p className="text-[10px] text-muted-foreground mt-0.5">
                                                        {new Date(entry.createdAt).toLocaleString("en-IN")}
                                                    </p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Shipping Section */}
                        {isSeller && order.status === "PAID_PENDING_SHIPMENT" && !order.shipment && (
                            <div className="rounded-2xl border bg-card p-6">
                                <h2 className="font-semibold mb-2 flex items-center gap-2">
                                    <Truck className="w-5 h-5 text-blue-500" /> Ship This Order
                                </h2>
                                <p className="text-sm text-muted-foreground mb-4">
                                    Enter approximate package dimensions to create a shipment.
                                </p>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                                    {(["weight", "length", "width", "height"] as const).map((dim) => (
                                        <div key={dim}>
                                            <label className="text-[11px] text-muted-foreground capitalize">
                                                {dim} {dim === "weight" ? "(kg)" : "(cm)"}
                                            </label>
                                            <input
                                                type="number"
                                                step="0.1"
                                                value={packageDims[dim]}
                                                onChange={(e) => setPackageDims((p) => ({ ...p, [dim]: Number(e.target.value) }))}
                                                className="w-full h-8 px-2 rounded-lg border bg-background text-sm mt-1"
                                            />
                                        </div>
                                    ))}
                                </div>
                                <button
                                    onClick={handleCreateShipment}
                                    disabled={isShipping}
                                    className="px-6 h-10 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                                >
                                    {isShipping ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                                    Create Shipment
                                </button>
                            </div>
                        )}

                        {/* Tracking Info */}
                        {order.shipment && (
                            <div className="rounded-2xl border bg-card p-6">
                                <h2 className="font-semibold mb-4 flex items-center gap-2">
                                    <Truck className="w-5 h-5 text-cyan-500" /> Shipping & Tracking
                                </h2>
                                <div className="space-y-3 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Courier</span>
                                        <span className="font-medium">{order.shipment.courierName || "Assigned"}</span>
                                    </div>
                                    {order.shipment.awbCode && (
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">AWB / Tracking #</span>
                                            <span className="font-mono text-xs">{order.shipment.awbCode}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Status</span>
                                        <span className="px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400 text-xs font-semibold">
                                            {order.shipment.trackingStatus?.replace(/_/g, " ")}
                                        </span>
                                    </div>
                                    {order.shipment.estimatedDeliveryDate && (
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Est. Delivery</span>
                                            <span>{new Date(order.shipment.estimatedDeliveryDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                                        </div>
                                    )}
                                </div>

                                {/* Live tracking activities */}
                                {shipmentTracking?.liveTracking?.activities?.length > 0 && (
                                    <div className="mt-4 pt-4 border-t">
                                        <h3 className="text-xs font-semibold text-muted-foreground uppercase mb-3">Live Tracking</h3>
                                        <div className="space-y-3">
                                            {shipmentTracking.liveTracking.activities.map((a: any, i: number) => (
                                                <div key={i} className="flex gap-3">
                                                    <div className="relative">
                                                        <div className={cn("w-2 h-2 rounded-full mt-1.5", i === 0 ? "bg-cyan-500" : "bg-muted-foreground/30")} />
                                                        {i < shipmentTracking.liveTracking.activities.length - 1 && (
                                                            <div className="absolute top-3 left-1/2 -translate-x-1/2 w-px h-4 bg-border" />
                                                        )}
                                                    </div>
                                                    <div>
                                                        <p className={cn("text-xs font-medium", i === 0 ? "text-foreground" : "text-muted-foreground")}>
                                                            {a.status}{a.location ? ` · ${a.location}` : ""}
                                                        </p>
                                                        <p className="text-[10px] text-muted-foreground">
                                                            {new Date(a.date).toLocaleString("en-IN")}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {isSeller && order.shipment.shiprocketShipmentId && (
                                    <button
                                        onClick={handleDownloadLabel}
                                        className="mt-4 flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                                    >
                                        <FileDown className="w-4 h-4" /> Download Shipping Label
                                    </button>
                                )}
                            </div>
                        )}

                        {/* Confirm Delivery Actions */}
                        {isBuyer && order.status === "DELIVERED" && (
                            <div className="rounded-2xl border bg-card p-6">
                                <h2 className="font-semibold mb-2">Confirm Delivery</h2>
                                <p className="text-sm text-muted-foreground mb-4">
                                    Please inspect the item. Once you confirm, the payment will be released to the seller.
                                </p>
                                <button
                                    onClick={handleConfirmDelivery}
                                    disabled={isConfirming}
                                    className="px-6 h-10 bg-emerald-600 text-white font-semibold rounded-xl hover:bg-emerald-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                                >
                                    {isConfirming ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                                    Confirm Receipt
                                </button>
                            </div>
                        )}

                        {/* Raise Dispute */}
                        {isBuyer && ["DELIVERED", "SHIPPED", "IN_TRANSIT"].includes(order.status) && !order.dispute && (
                            <div className="rounded-2xl border bg-card p-6">
                                {!showDisputeForm ? (
                                    <button
                                        onClick={() => setShowDisputeForm(true)}
                                        className="flex items-center gap-2 text-sm font-medium text-amber-600 hover:text-amber-700 transition-colors"
                                    >
                                        <AlertTriangle className="w-4 h-4" /> Report an Issue
                                    </button>
                                ) : (
                                    <>
                                        <h2 className="font-semibold mb-3 flex items-center gap-2">
                                            <AlertTriangle className="w-5 h-5 text-amber-500" /> Raise a Dispute
                                        </h2>
                                        <div className="space-y-3">
                                            <div>
                                                <label className="text-xs text-muted-foreground">Reason</label>
                                                <select
                                                    value={disputeReason}
                                                    onChange={(e) => setDisputeReason(e.target.value)}
                                                    className="w-full h-9 px-3 mt-1 rounded-lg border bg-background text-sm"
                                                >
                                                    <option value="NOT_DELIVERED">Item Not Delivered</option>
                                                    <option value="NOT_AS_DESCRIBED">Not As Described</option>
                                                    <option value="OTHER">Other</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="text-xs text-muted-foreground">Description</label>
                                                <textarea
                                                    value={disputeDesc}
                                                    onChange={(e) => setDisputeDesc(e.target.value)}
                                                    placeholder="Describe the issue..."
                                                    className="w-full h-20 px-3 py-2 mt-1 rounded-lg border bg-background text-sm resize-none"
                                                />
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={async () => {
                                                        setIsDisputing(true);
                                                        try {
                                                            await fetch("/api/disputes", {
                                                                method: "POST",
                                                                headers: { "Content-Type": "application/json" },
                                                                body: JSON.stringify({ orderId: params.id, reason: disputeReason, description: disputeDesc }),
                                                            });
                                                            const updated = await fetch(`/api/orders/${params.id}`).then((r) => r.json());
                                                            setOrder(updated);
                                                            setShowDisputeForm(false);
                                                        } catch { } finally { setIsDisputing(false); }
                                                    }}
                                                    disabled={isDisputing}
                                                    className="px-4 h-9 bg-amber-600 text-white font-semibold rounded-lg text-sm hover:bg-amber-700 disabled:opacity-50 flex items-center gap-2"
                                                >
                                                    {isDisputing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                                    Submit Dispute
                                                </button>
                                                <button
                                                    onClick={() => setShowDisputeForm(false)}
                                                    className="px-4 h-9 border rounded-lg text-sm hover:bg-accent"
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-4">
                        {/* Price */}
                        <div className="rounded-2xl border bg-card p-6">
                            <h2 className="font-semibold mb-3">Payment</h2>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Item Price</span>
                                    <span>{formatPrice(order.itemPrice)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Shipping</span>
                                    <span>{order.shippingCost > 0 ? formatPrice(order.shippingCost) : "Free"}</span>
                                </div>
                                {isSeller && (
                                    <>
                                        <div className="flex justify-between text-xs">
                                            <span className="text-muted-foreground">Commission</span>
                                            <span className="text-red-500">-{formatPrice(order.sellerCommission)}</span>
                                        </div>
                                        <div className="flex justify-between text-xs">
                                            <span className="text-muted-foreground">GST</span>
                                            <span className="text-red-500">-{formatPrice(order.gstAmount)}</span>
                                        </div>
                                    </>
                                )}
                                <div className="border-t pt-2">
                                    <div className="flex justify-between font-bold">
                                        <span>{isSeller ? "Your Payout" : "Total Paid"}</span>
                                        <span className="text-primary">
                                            {formatPrice(isSeller ? order.sellerPayout : order.totalAmount)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Parties */}
                        <div className="rounded-2xl border bg-card p-6">
                            <h2 className="font-semibold mb-3">{isBuyer ? "Seller" : "Buyer"}</h2>
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                                    {(isBuyer
                                        ? order.seller?.profile?.displayName || order.seller?.email
                                        : order.buyer?.profile?.displayName || order.buyer?.email
                                    )?.charAt(0)?.toUpperCase()}
                                </div>
                                <div>
                                    <p className="font-medium text-sm">
                                        {isBuyer
                                            ? order.seller?.profile?.displayName || order.seller?.email?.split("@")[0]
                                            : order.buyer?.profile?.displayName || order.buyer?.email?.split("@")[0]}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {isBuyer
                                            ? order.seller?.profile?.city || ""
                                            : order.buyer?.profile?.city || ""}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Dates */}
                        <div className="rounded-2xl border bg-card p-6">
                            <h2 className="font-semibold mb-3">Details</h2>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Ordered</span>
                                    <span>{new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                                </div>
                                {order.buyerConfirmedAt && (
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Confirmed</span>
                                        <span>{new Date(order.buyerConfirmedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

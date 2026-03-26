"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Package, Unlock } from "lucide-react";
import { cn } from "@/lib/utils";

function formatPrice(paise: number): string {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);
}

const statusColors: Record<string, string> = {
    PENDING_PAYMENT: "bg-yellow-100 text-yellow-700",
    PAID_PENDING_SHIPMENT: "bg-blue-100 text-blue-700",
    SHIPPED: "bg-cyan-100 text-cyan-700",
    IN_TRANSIT: "bg-indigo-100 text-indigo-700",
    OUT_FOR_DELIVERY: "bg-purple-100 text-purple-700",
    DELIVERED: "bg-emerald-100 text-emerald-700",
    BUYER_CONFIRMED: "bg-green-100 text-green-700",
    ESCROW_RELEASED: "bg-green-100 text-green-700",
    CANCELLED: "bg-gray-100 text-gray-600",
    REFUNDED: "bg-red-100 text-red-700",
    DISPUTED: "bg-orange-100 text-orange-700",
};

export default function AdminOrdersPage() {
    const [orders, setOrders] = useState<any[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [statusFilter, setStatusFilter] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [releasingId, setReleasingId] = useState<string | null>(null);

    const fetchOrders = async (p: number) => {
        setIsLoading(true);
        try {
            const params = new URLSearchParams({ page: String(p) });
            if (statusFilter) params.set("status", statusFilter);
            const res = await fetch(`/api/admin/orders?${params}`);
            const data = await res.json();
            setOrders(data.orders || []);
            setTotal(data.total || 0);
            setTotalPages(data.totalPages || 1);
        } catch { } finally { setIsLoading(false); }
    };

    useEffect(() => { fetchOrders(page); }, [page, statusFilter]);

    const releaseEscrow = async (orderId: string) => {
        if (!confirm("Are you sure you want to manually release escrow for this order? This will initiate the seller payout.")) return;
        setReleasingId(orderId);
        try {
            const res = await fetch("/api/admin/orders", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orderId, action: "release_escrow" }),
            });
            const data = await res.json();
            if (!res.ok) {
                alert(data.error || "Failed to release escrow");
            } else {
                fetchOrders(page);
            }
        } catch {
            alert("Network error");
        } finally {
            setReleasingId(null);
        }
    };

    return (
        <div className="p-6 lg:p-8">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-bold">Orders</h1>
                    <p className="text-sm text-muted-foreground">{total} total</p>
                </div>
            </div>

            <div className="mb-6">
                <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="h-9 px-3 rounded-lg border bg-background text-sm">
                    <option value="">All Status</option>
                    {Object.keys(statusColors).map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                </select>
            </div>

            {isLoading ? (
                <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : (
                <div className="rounded-2xl border bg-card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-xs text-muted-foreground border-b bg-muted/30">
                                    <th className="px-4 py-3">Order</th>
                                    <th className="px-4 py-3">Buyer</th>
                                    <th className="px-4 py-3">Seller</th>
                                    <th className="px-4 py-3">Amount</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Shipping</th>
                                    <th className="px-4 py-3">Date</th>
                                    <th className="px-4 py-3">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.map((o) => (
                                    <tr key={o.id} className="border-b last:border-0 hover:bg-accent/30">
                                        <td className="px-4 py-3">
                                            <Link href={`/dashboard/orders/${o.id}`} className="flex items-center gap-2 group">
                                                <div className="w-8 h-8 rounded bg-muted shrink-0 overflow-hidden">
                                                    {o.listing.images?.[0] ? <img src={o.listing.images[0].url} alt="" className="w-full h-full object-cover" /> : <Package className="w-3 h-3 m-auto text-muted-foreground" />}
                                                </div>
                                                <p className="text-xs font-medium truncate max-w-[150px] group-hover:text-primary">{o.listing.title}</p>
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3 text-xs">{o.buyer?.profile?.displayName || o.buyer?.email?.split("@")[0]}</td>
                                        <td className="px-4 py-3 text-xs">{o.seller?.profile?.displayName || o.seller?.email?.split("@")[0]}</td>
                                        <td className="px-4 py-3 text-xs font-medium">{formatPrice(o.totalAmount)}</td>
                                        <td className="px-4 py-3">
                                            <span className={cn("text-[10px] px-2 py-0.5 rounded-full font-semibold", statusColors[o.status] || "bg-muted")}>
                                                {o.status.replace(/_/g, " ")}
                                            </span>
                                            {o.dispute && <span className="ml-1 text-[10px] text-orange-600">⚠</span>}
                                        </td>
                                        <td className="px-4 py-3 text-[10px] text-muted-foreground">
                                            {o.shipment ? `${o.shipment.courierName || ""} ${o.shipment.trackingStatus?.replace(/_/g, " ")}` : "—"}
                                        </td>
                                        <td className="px-4 py-3 text-[10px] text-muted-foreground">
                                            {new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                                        </td>
                                        <td className="px-4 py-3">
                                            {["DELIVERED", "BUYER_CONFIRMED", "PAID_PENDING_SHIPMENT"].includes(o.status) && (
                                                <button
                                                    onClick={() => releaseEscrow(o.id)}
                                                    disabled={releasingId === o.id}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-semibold rounded-lg bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:hover:bg-emerald-900/50 transition-colors disabled:opacity-50"
                                                >
                                                    {releasingId === o.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Unlock className="w-3 h-3" />}
                                                    Release Escrow
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between px-4 py-3 border-t text-sm">
                            <span className="text-muted-foreground">Page {page} of {totalPages}</span>
                            <div className="flex gap-1">
                                <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1 border rounded text-xs disabled:opacity-30">Prev</button>
                                <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="px-3 py-1 border rounded text-xs disabled:opacity-30">Next</button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

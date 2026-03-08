"use client";

import { useEffect, useState } from "react";
import { Loader2, AlertTriangle, CheckCircle, Eye, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

function formatPrice(paise: number): string {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);
}

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
    OPEN: { label: "Open", color: "bg-red-100 text-red-700", icon: AlertTriangle },
    AUTO_RESOLVED: { label: "Auto-Resolved", color: "bg-blue-100 text-blue-700", icon: CheckCircle },
    MANUAL_REVIEW: { label: "Under Review", color: "bg-amber-100 text-amber-700", icon: Eye },
    RESOLVED: { label: "Resolved", color: "bg-emerald-100 text-emerald-700", icon: CheckCircle },
};

const reasonLabels: Record<string, string> = {
    NOT_DELIVERED: "Not Delivered",
    NOT_AS_DESCRIBED: "Not As Described",
    OTHER: "Other",
};

export default function AdminDisputesPage() {
    const [disputes, setDisputes] = useState<any[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [statusFilter, setStatusFilter] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [resolving, setResolving] = useState<string | null>(null);

    const fetchDisputes = async (p: number) => {
        setIsLoading(true);
        try {
            const params = new URLSearchParams({ page: String(p) });
            if (statusFilter) params.set("status", statusFilter);
            const res = await fetch(`/api/admin/disputes?${params}`);
            const data = await res.json();
            setDisputes(data.disputes || []);
            setTotal(data.total || 0);
            setTotalPages(data.totalPages || 1);
        } catch { } finally { setIsLoading(false); }
    };

    useEffect(() => { fetchDisputes(page); }, [page, statusFilter]);

    const handleResolve = async (disputeId: string, resolution: string) => {
        setResolving(disputeId);
        try {
            await fetch(`/api/disputes/${disputeId}/resolve`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ resolution, adminNotes: `Resolved via admin panel: ${resolution}` }),
            });
            fetchDisputes(page);
        } catch { } finally { setResolving(null); }
    };

    return (
        <div className="p-6 lg:p-8">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-bold">Disputes</h1>
                    <p className="text-sm text-muted-foreground">{total} total</p>
                </div>
            </div>

            <div className="mb-6">
                <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="h-9 px-3 rounded-lg border bg-background text-sm">
                    <option value="">All Status</option>
                    <option value="OPEN">Open</option>
                    <option value="MANUAL_REVIEW">Under Review</option>
                    <option value="AUTO_RESOLVED">Auto-Resolved</option>
                    <option value="RESOLVED">Resolved</option>
                </select>
            </div>

            {isLoading ? (
                <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : disputes.length === 0 ? (
                <div className="text-center py-16 rounded-2xl border bg-card">
                    <CheckCircle className="w-12 h-12 text-emerald-300 mx-auto mb-3" />
                    <h2 className="font-semibold">No disputes</h2>
                    <p className="text-sm text-muted-foreground">All clear!</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {disputes.map((d) => {
                        const st = statusConfig[d.status] || { label: d.status, color: "bg-muted", icon: Clock };
                        const StIcon = st.icon;
                        const isActionable = d.status === "OPEN" || d.status === "MANUAL_REVIEW";

                        return (
                            <div key={d.id} className="rounded-2xl border bg-card p-5">
                                <div className="flex items-start justify-between gap-4 mb-3">
                                    <div>
                                        <p className="font-semibold text-sm">{d.order?.listing?.title || "Order"}</p>
                                        <p className="text-xs text-muted-foreground mt-0.5">
                                            {reasonLabels[d.reason]} · Raised by {d.raisedBy?.profile?.displayName || d.raisedBy?.email?.split("@")[0]}
                                        </p>
                                        <p className="text-[10px] text-muted-foreground mt-0.5">
                                            Buyer: {d.order?.buyer?.profile?.displayName || d.order?.buyer?.email?.split("@")[0]}
                                            {" · "}Seller: {d.order?.seller?.profile?.displayName || d.order?.seller?.email?.split("@")[0]}
                                            {" · "}Amount: {formatPrice(d.order?.totalAmount || 0)}
                                        </p>
                                    </div>
                                    <span className={cn("shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1", st.color)}>
                                        <StIcon className="w-3 h-3" />{st.label}
                                    </span>
                                </div>

                                {d.description && <p className="text-xs text-muted-foreground mb-3 border-l-2 pl-3">{d.description}</p>}

                                {d.evidence?.length > 0 && (
                                    <p className="text-[10px] text-muted-foreground mb-3">{d.evidence.length} evidence item(s) submitted</p>
                                )}

                                {isActionable && (
                                    <div className="flex gap-2 pt-2 border-t">
                                        <button
                                            onClick={() => handleResolve(d.id, "REFUND_FULL")}
                                            disabled={resolving === d.id}
                                            className="text-[11px] px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-medium disabled:opacity-50"
                                        >
                                            {resolving === d.id ? <Loader2 className="w-3 h-3 animate-spin inline" /> : null} Full Refund
                                        </button>
                                        <button
                                            onClick={() => handleResolve(d.id, "REFUND_PARTIAL")}
                                            disabled={resolving === d.id}
                                            className="text-[11px] px-3 py-1.5 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 font-medium disabled:opacity-50"
                                        >
                                            Partial Refund
                                        </button>
                                        <button
                                            onClick={() => handleResolve(d.id, "RELEASE_TO_SELLER")}
                                            disabled={resolving === d.id}
                                            className="text-[11px] px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 font-medium disabled:opacity-50"
                                        >
                                            Release to Seller
                                        </button>
                                    </div>
                                )}

                                {d.resolution && (
                                    <p className="text-xs text-emerald-600 font-medium mt-2">
                                        Resolution: {d.resolution === "REFUND_FULL" ? "Full Refund" : d.resolution === "REFUND_PARTIAL" ? "Partial Refund" : "Released to Seller"}
                                    </p>
                                )}
                            </div>
                        );
                    })}

                    {totalPages > 1 && (
                        <div className="flex items-center justify-between text-sm pt-2">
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

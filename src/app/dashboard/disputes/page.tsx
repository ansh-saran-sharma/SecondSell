"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import {
    AlertTriangle,
    Package,
    Loader2,
    Clock,
    CheckCircle,
    Eye,
    MessageSquare,
    ArrowRight,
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
    OPEN: { label: "Open", color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400", icon: AlertTriangle },
    AUTO_RESOLVED: { label: "Auto-Resolved", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400", icon: CheckCircle },
    MANUAL_REVIEW: { label: "Under Review", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400", icon: Eye },
    RESOLVED: { label: "Resolved", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400", icon: CheckCircle },
};

const reasonLabels: Record<string, string> = {
    NOT_DELIVERED: "Item Not Delivered",
    NOT_AS_DESCRIBED: "Not As Described",
    OTHER: "Other Issue",
};

export default function DisputesPage() {
    const router = useRouter();
    const { user, isAuthenticated, isLoading: authLoading } = useAuth();
    const [disputes, setDisputes] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!authLoading && !isAuthenticated) router.push("/login");
    }, [authLoading, isAuthenticated, router]);

    useEffect(() => {
        if (!isAuthenticated) return;
        fetch("/api/disputes")
            .then((res) => res.json())
            .then((data) => setDisputes(data.disputes || []))
            .catch(() => { })
            .finally(() => setIsLoading(false));
    }, [isAuthenticated]);

    if (authLoading || isLoading) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950/50">
            <div className="max-w-4xl mx-auto px-4 py-8 lg:py-12">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-2xl font-bold">Disputes</h1>
                        <p className="text-sm text-muted-foreground mt-1">
                            Track and manage order disputes
                        </p>
                    </div>
                </div>

                {disputes.length === 0 ? (
                    <div className="text-center py-16 rounded-2xl border bg-card">
                        <AlertTriangle className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" />
                        <h2 className="text-lg font-semibold mb-2">No Disputes</h2>
                        <p className="text-sm text-muted-foreground mb-6">
                            You have no active or past disputes.
                        </p>
                        <Link
                            href="/dashboard/orders"
                            className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                        >
                            View Your Orders <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {disputes.map((d) => {
                            const st = statusConfig[d.status] || { label: d.status, color: "bg-muted text-muted-foreground", icon: Clock };
                            const StIcon = st.icon;
                            const isBuyer = d.raisedById === user?.id;
                            const listing = d.order?.listing;

                            return (
                                <Link
                                    key={d.id}
                                    href={`/dashboard/orders/${d.order?.id}`}
                                    className="flex items-start gap-4 p-4 rounded-2xl border bg-card hover:bg-accent/50 transition-colors"
                                >
                                    {/* Listing thumbnail */}
                                    <div className="w-14 h-14 rounded-xl overflow-hidden bg-muted shrink-0">
                                        {listing?.images?.[0] ? (
                                            <img src={listing.images[0].url} alt={listing.title} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center">
                                                <Package className="w-5 h-5 text-muted-foreground" />
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <p className="font-semibold text-sm truncate">{listing?.title || "Order"}</p>
                                                <p className="text-xs text-muted-foreground mt-0.5">
                                                    {reasonLabels[d.reason] || d.reason}
                                                    {isBuyer ? " · You raised" : " · Raised by buyer"}
                                                </p>
                                            </div>
                                            <span className={cn("shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1", st.color)}>
                                                <StIcon className="w-3 h-3" />
                                                {st.label}
                                            </span>
                                        </div>

                                        {d.description && (
                                            <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">{d.description}</p>
                                        )}

                                        <div className="flex items-center gap-3 mt-2 text-[11px] text-muted-foreground">
                                            <span>{new Date(d.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                                            {d.evidence?.length > 0 && (
                                                <span className="flex items-center gap-0.5">
                                                    <MessageSquare className="w-3 h-3" /> {d.evidence.length} evidence
                                                </span>
                                            )}
                                            {d.resolution && (
                                                <span className="font-medium text-emerald-600">
                                                    {d.resolution === "REFUND_FULL" ? "Full Refund" : d.resolution === "REFUND_PARTIAL" ? "Partial Refund" : "Released to Seller"}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import {
    Package,
    Plus,
    Eye,
    Edit,
    Trash2,
    MoreVertical,
    Loader2,
    MapPin,
    CheckCircle2,
    Clock,
    XCircle,
    AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MyListing {
    id: string;
    title: string;
    price: number;
    condition: string;
    city: string;
    status: string;
    viewsCount: number;
    createdAt: string;
    images: { url: string }[];
    category: { name: string };
}

const statusConfig: Record<string, { label: string; icon: any; color: string }> = {
    DRAFT: { label: "Draft", icon: Clock, color: "text-gray-500 bg-gray-100 dark:bg-gray-800" },
    ACTIVE: { label: "Active", icon: CheckCircle2, color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30" },
    SOLD: { label: "Sold", icon: Package, color: "text-blue-600 bg-blue-100 dark:bg-blue-900/30" },
    REMOVED: { label: "Removed", icon: XCircle, color: "text-red-600 bg-red-100 dark:bg-red-900/30" },
    UNDER_REVIEW: { label: "Under Review", icon: AlertTriangle, color: "text-amber-600 bg-amber-100 dark:bg-amber-900/30" },
};

const conditionLabels: Record<string, string> = {
    LIKE_NEW: "Like New",
    GOOD: "Good",
    FAIR: "Fair",
    POOR: "Poor",
};

function formatPrice(paise: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(paise / 100);
}

export default function MyListingsPage() {
    const { user, isAuthenticated, isLoading: authLoading } = useAuth();
    const router = useRouter();
    const [listings, setListings] = useState<MyListing[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [filter, setFilter] = useState<string>("all");
    const [menuOpen, setMenuOpen] = useState<string | null>(null);

    // Auth check
    useEffect(() => {
        if (!authLoading && !isAuthenticated) router.push("/login");
    }, [authLoading, isAuthenticated, router]);

    // Fetch my listings
    useEffect(() => {
        if (!isAuthenticated) return;

        async function fetchMyListings() {
            try {
                // Use a dedicated endpoint for user's own listings
                const res = await fetch("/api/listings/mine");
                if (res.ok) {
                    const data = await res.json();
                    setListings(data.listings || data);
                }
            } catch {
            } finally {
                setIsLoading(false);
            }
        }

        fetchMyListings();
    }, [isAuthenticated]);

    const filteredListings = filter === "all"
        ? listings
        : listings.filter((l) => l.status === filter);

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to remove this listing?")) return;
        try {
            const res = await fetch(`/api/listings/${id}`, { method: "DELETE" });
            if (res.ok) {
                setListings((prev) => prev.map((l) => l.id === id ? { ...l, status: "REMOVED" } : l));
            }
        } catch { }
        setMenuOpen(null);
    };

    const handleStatusToggle = async (id: string, currentStatus: string) => {
        const newStatus = currentStatus === "ACTIVE" ? "DRAFT" : "ACTIVE";
        try {
            const res = await fetch(`/api/listings/${id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: newStatus }),
            });
            if (res.ok) {
                setListings((prev) => prev.map((l) => l.id === id ? { ...l, status: newStatus } : l));
            }
        } catch { }
        setMenuOpen(null);
    };

    if (authLoading || isLoading) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950/50">
            <div className="max-w-5xl mx-auto px-4 py-8 lg:py-12">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-2xl font-bold">My Listings</h1>
                        <p className="text-sm text-muted-foreground">{listings.length} total listings</p>
                    </div>
                    <Link
                        href="/sell"
                        className="flex items-center gap-1.5 px-4 h-10 bg-gradient-primary text-white font-semibold rounded-xl shadow-md hover:shadow-lg transition-all text-sm"
                    >
                        <Plus className="w-4 h-4" />
                        New Listing
                    </Link>
                </div>

                {/* Filter Tabs */}
                <div className="flex gap-1 mb-6 overflow-x-auto pb-1">
                    {[
                        { key: "all", label: "All" },
                        { key: "ACTIVE", label: "Active" },
                        { key: "DRAFT", label: "Drafts" },
                        { key: "SOLD", label: "Sold" },
                        { key: "REMOVED", label: "Removed" },
                    ].map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => setFilter(tab.key)}
                            className={cn(
                                "px-3.5 h-8 rounded-lg text-sm font-medium transition-colors whitespace-nowrap",
                                filter === tab.key
                                    ? "bg-primary text-white shadow-sm"
                                    : "bg-card border hover:bg-accent"
                            )}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {filteredListings.length === 0 ? (
                    <div className="text-center py-20 rounded-2xl border bg-card">
                        <Package className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold mb-1">
                            {filter === "all" ? "No listings yet" : `No ${filter.toLowerCase()} listings`}
                        </h3>
                        <p className="text-sm text-muted-foreground mb-4">
                            {filter === "all"
                                ? "Start selling by creating your first listing"
                                : "No listings match this filter"}
                        </p>
                        {filter === "all" && (
                            <Link
                                href="/sell"
                                className="inline-flex items-center gap-1.5 px-5 h-10 bg-gradient-primary text-white font-semibold rounded-xl shadow-md"
                            >
                                <Plus className="w-4 h-4" />
                                Create Listing
                            </Link>
                        )}
                    </div>
                ) : (
                    <div className="space-y-3">
                        {filteredListings.map((listing) => {
                            const status = statusConfig[listing.status] || statusConfig.DRAFT;
                            const StatusIcon = status.icon;

                            return (
                                <div
                                    key={listing.id}
                                    className="rounded-xl border bg-card p-4 flex gap-4 hover:shadow-md transition-shadow"
                                >
                                    {/* Thumbnail */}
                                    <Link href={`/listing/${listing.id}`} className="shrink-0">
                                        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg bg-muted overflow-hidden">
                                            {listing.images[0] ? (
                                                <img src={listing.images[0].url} alt="" className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center">
                                                    <Package className="w-8 h-8 text-muted-foreground/40" />
                                                </div>
                                            )}
                                        </div>
                                    </Link>

                                    {/* Info */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-start justify-between gap-2">
                                            <Link href={`/listing/${listing.id}`} className="hover:text-primary transition-colors">
                                                <h3 className="font-semibold text-sm line-clamp-1">{listing.title}</h3>
                                            </Link>

                                            {/* Actions Menu */}
                                            <div className="relative shrink-0">
                                                <button
                                                    onClick={() => setMenuOpen(menuOpen === listing.id ? null : listing.id)}
                                                    className="p-1.5 rounded-lg hover:bg-accent transition-colors"
                                                >
                                                    <MoreVertical className="w-4 h-4" />
                                                </button>
                                                {menuOpen === listing.id && (
                                                    <div className="absolute right-0 top-full mt-1 w-40 rounded-xl border bg-card shadow-lg py-1 z-10 animate-fade-in">
                                                        <Link
                                                            href={`/listing/${listing.id}`}
                                                            className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-accent transition-colors"
                                                        >
                                                            <Eye className="w-3.5 h-3.5" />
                                                            View
                                                        </Link>
                                                        {listing.status !== "REMOVED" && listing.status !== "SOLD" && (
                                                            <>
                                                                <button
                                                                    onClick={() => handleStatusToggle(listing.id, listing.status)}
                                                                    className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-accent transition-colors"
                                                                >
                                                                    {listing.status === "ACTIVE" ? (
                                                                        <>
                                                                            <Clock className="w-3.5 h-3.5" />
                                                                            Unpublish
                                                                        </>
                                                                    ) : (
                                                                        <>
                                                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                                                            Publish
                                                                        </>
                                                                    )}
                                                                </button>
                                                                <button
                                                                    onClick={() => handleDelete(listing.id)}
                                                                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                    Remove
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <p className="text-lg font-bold text-primary mt-0.5">{formatPrice(listing.price)}</p>

                                        <div className="flex flex-wrap items-center gap-2 mt-2">
                                            <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold", status.color)}>
                                                <StatusIcon className="w-3 h-3" />
                                                {status.label}
                                            </span>
                                            <span className="text-[11px] text-muted-foreground">{listing.category.name}</span>
                                            <span className="text-[11px] text-muted-foreground">·</span>
                                            <span className="text-[11px] text-muted-foreground">{conditionLabels[listing.condition]}</span>
                                            <span className="text-[11px] text-muted-foreground flex items-center gap-0.5">
                                                <Eye className="w-3 h-3" /> {listing.viewsCount}
                                            </span>
                                            <span className="text-[11px] text-muted-foreground flex items-center gap-0.5">
                                                <MapPin className="w-3 h-3" /> {listing.city}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

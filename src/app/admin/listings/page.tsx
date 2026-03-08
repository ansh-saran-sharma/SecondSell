"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Search, Package, Eye, Trash2, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";

function formatPrice(paise: number): string {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);
}

const statusColors: Record<string, string> = {
    ACTIVE: "bg-emerald-100 text-emerald-700",
    DRAFT: "bg-yellow-100 text-yellow-700",
    SOLD: "bg-blue-100 text-blue-700",
    REMOVED: "bg-red-100 text-red-700",
    EXPIRED: "bg-gray-100 text-gray-600",
};

export default function AdminListingsPage() {
    const [listings, setListings] = useState<any[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [isLoading, setIsLoading] = useState(true);

    const fetchListings = async (p: number) => {
        setIsLoading(true);
        try {
            const params = new URLSearchParams({ page: String(p) });
            if (search) params.set("search", search);
            if (statusFilter) params.set("status", statusFilter);
            const res = await fetch(`/api/admin/listings?${params}`);
            const data = await res.json();
            setListings(data.listings || []);
            setTotal(data.total || 0);
            setTotalPages(data.totalPages || 1);
        } catch { } finally { setIsLoading(false); }
    };

    useEffect(() => { fetchListings(page); }, [page, statusFilter]);

    const handleModerate = async (listingId: string, action: "remove" | "approve") => {
        await fetch("/api/admin/listings", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ listingId, action }),
        });
        setListings((prev) => prev.map((l) => l.id === listingId ? { ...l, status: action === "remove" ? "REMOVED" : "ACTIVE" } : l));
    };

    return (
        <div className="p-6 lg:p-8">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-bold">Listings</h1>
                    <p className="text-sm text-muted-foreground">{total} total</p>
                </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-6">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && fetchListings(1)}
                        placeholder="Search title or seller..."
                        className="w-full h-9 pl-9 pr-3 rounded-lg border bg-background text-sm"
                    />
                </div>
                <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="h-9 px-3 rounded-lg border bg-background text-sm">
                    <option value="">All Status</option>
                    <option value="ACTIVE">Active</option>
                    <option value="DRAFT">Draft</option>
                    <option value="SOLD">Sold</option>
                    <option value="REMOVED">Removed</option>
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
                                    <th className="px-4 py-3">Listing</th>
                                    <th className="px-4 py-3">Price</th>
                                    <th className="px-4 py-3">Seller</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Views</th>
                                    <th className="px-4 py-3">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {listings.map((l) => (
                                    <tr key={l.id} className="border-b last:border-0 hover:bg-accent/30">
                                        <td className="px-4 py-3">
                                            <Link href={`/listing/${l.id}`} className="flex items-center gap-2 group">
                                                <div className="w-10 h-10 rounded-lg overflow-hidden bg-muted shrink-0">
                                                    {l.images?.[0] ? <img src={l.images[0].url} alt="" className="w-full h-full object-cover" /> : <Package className="w-4 h-4 m-auto text-muted-foreground" />}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-xs font-medium truncate max-w-[200px] group-hover:text-primary">{l.title}</p>
                                                    <p className="text-[10px] text-muted-foreground">{l.category?.name} · {l.city}</p>
                                                </div>
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3 font-medium text-xs">{formatPrice(l.price)}</td>
                                        <td className="px-4 py-3 text-xs text-muted-foreground">{l.seller?.profile?.displayName || l.seller?.email?.split("@")[0]}</td>
                                        <td className="px-4 py-3">
                                            <span className={cn("text-[10px] px-2 py-0.5 rounded-full font-semibold", statusColors[l.status] || "bg-muted")}>{l.status}</span>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-muted-foreground flex items-center gap-1"><Eye className="w-3 h-3" />{l.viewsCount}</td>
                                        <td className="px-4 py-3">
                                            <div className="flex gap-1">
                                                {l.status === "ACTIVE" && (
                                                    <button onClick={() => handleModerate(l.id, "remove")} className="text-[10px] px-2 py-1 rounded bg-red-50 text-red-600 hover:bg-red-100 flex items-center gap-0.5"><Trash2 className="w-3 h-3" />Remove</button>
                                                )}
                                                {l.status === "REMOVED" && (
                                                    <button onClick={() => handleModerate(l.id, "approve")} className="text-[10px] px-2 py-1 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100 flex items-center gap-0.5"><CheckCircle className="w-3 h-3" />Restore</button>
                                                )}
                                            </div>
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

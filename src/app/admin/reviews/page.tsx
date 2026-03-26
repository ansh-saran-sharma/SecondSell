"use client";

import { useEffect, useState } from "react";
import { Loader2, Search, Star, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";

export default function AdminReviewsPage() {
    const [reviews, setReviews] = useState<any[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [search, setSearch] = useState("");
    const [isLoading, setIsLoading] = useState(true);

    const fetchReviews = async (p: number, q: string) => {
        setIsLoading(true);
        try {
            const res = await fetch(`/api/admin/reviews?page=${p}&search=${encodeURIComponent(q)}`);
            const data = await res.json();
            setReviews(data.reviews || []);
            setTotal(data.total || 0);
            setTotalPages(data.totalPages || 1);
        } catch { } finally { setIsLoading(false); }
    };

    useEffect(() => { fetchReviews(page, search); }, [page]);

    const handleSearch = () => { setPage(1); fetchReviews(1, search); };

    const handleFeatureToggle = async (reviewId: string, currentStatus: boolean) => {
        try {
            const res = await fetch("/api/admin/reviews", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ reviewId, isFeatured: !currentStatus }),
            });
            const data = await res.json();

            if (!res.ok) {
                alert(data.error || "Failed to update review");
                return;
            }

            alert(currentStatus ? "Review removed from homepage" : "Review featured on homepage");
            setReviews((prev) => prev.map((r) => r.id === reviewId ? { ...r, isFeatured: !currentStatus } : r));
        } catch (err) {
            alert("Something went wrong");
        }
    };

    return (
        <div className="p-6 lg:p-8">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-bold">Reviews</h1>
                    <p className="text-sm text-muted-foreground">{total} total reviews</p>
                </div>
            </div>

            <div className="flex gap-2 mb-6">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                        placeholder="Search text or author..."
                        className="w-full h-9 pl-9 pr-3 rounded-lg border bg-background text-sm"
                    />
                </div>
                <button onClick={handleSearch} className="px-4 h-9 bg-primary text-white text-sm font-medium rounded-lg">Search</button>
            </div>

            {isLoading ? (
                <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : (
                <div className="rounded-2xl border bg-card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-xs text-muted-foreground border-b bg-muted/30">
                                    <th className="px-4 py-3">Author</th>
                                    <th className="px-4 py-3">Review Text</th>
                                    <th className="px-4 py-3">Rating</th>
                                    <th className="px-4 py-3">Date</th>
                                    <th className="px-4 py-3">Homepage Status</th>
                                    <th className="px-4 py-3 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reviews.map((r) => (
                                    <tr key={r.id} className="border-b last:border-0 hover:bg-accent/30">
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <p className="font-medium text-sm">{r.name}</p>
                                            <p className="text-xs text-muted-foreground">{r.city || "-"}</p>
                                        </td>
                                        <td className="px-4 py-3 max-w-xs">
                                            <p className="text-sm line-clamp-2" title={r.text}>{r.text}</p>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <div className="flex items-center gap-0.5">
                                                {Array.from({ length: r.rating }).map((_, i) => (
                                                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                                ))}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                                            {new Date(r.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit" })}
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            {r.isFeatured ? (
                                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold flex items-center gap-1 w-fit">
                                                    <Star className="w-3 h-3 fill-emerald-600" /> Featured
                                                </span>
                                            ) : (
                                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-medium">
                                                    Hidden
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-right whitespace-nowrap">
                                            <button
                                                onClick={() => handleFeatureToggle(r.id, r.isFeatured)}
                                                className={cn("text-[11px] px-2.5 py-1.5 rounded-lg font-medium inline-flex items-center justify-center min-w-[100px] transition-colors",
                                                    r.isFeatured 
                                                        ? "bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-950/30" 
                                                        : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/30"
                                                )}
                                            >
                                                {r.isFeatured ? "Un-feature" : "Feature"}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {reviews.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                                            No reviews found.
                                        </td>
                                    </tr>
                                )}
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

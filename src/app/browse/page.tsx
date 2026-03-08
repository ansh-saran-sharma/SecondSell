"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
    Search,
    SlidersHorizontal,
    MapPin,
    Package,
    X,
    Loader2,
    Heart,
    Sparkles,
    IndianRupee,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";

interface ListingCard {
    id: string;
    title: string;
    price: number;
    condition: string;
    city: string;
    state: string | null;
    createdAt: string;
    viewsCount: number;
    isPromoted: boolean;
    category: { name: string; slug: string };
    subcategory: { name: string; slug: string } | null;
    images: { url: string }[];
    seller: {
        id: string;
        image: string | null;
        profile: { displayName: string | null; city: string | null } | null;
    };
    _count?: { favorites: number };
}

interface Category {
    id: string;
    name: string;
    slug: string;
    subcategories: { id: string; name: string; slug: string }[];
}

const conditionOptions = [
    { value: "LIKE_NEW", label: "Like New" },
    { value: "GOOD", label: "Good" },
    { value: "FAIR", label: "Fair" },
    { value: "POOR", label: "Poor" },
];

const sortOptions = [
    { value: "newest", label: "Newest First" },
    { value: "oldest", label: "Oldest First" },
    { value: "price_asc", label: "Price: Low → High" },
    { value: "price_desc", label: "Price: High → Low" },
    { value: "popular", label: "Most Viewed" },
];

const conditionColors: Record<string, string> = {
    LIKE_NEW: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
    GOOD: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    FAIR: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    POOR: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

function formatPrice(paise: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(paise / 100);
}

export default function BrowsePage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { isAuthenticated } = useAuth();

    const [listings, setListings] = useState<ListingCard[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [showFilters, setShowFilters] = useState(false);
    const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());

    // Filter state initialized from URL
    const [query, setQuery] = useState(searchParams.get("q") || "");
    const [selectedCategory, setSelectedCategory] = useState(searchParams.get("category") || "");
    const [selectedSubcategory, setSelectedSubcategory] = useState(searchParams.get("subcategory") || "");
    const [selectedCondition, setSelectedCondition] = useState(searchParams.get("condition") || "");
    const [selectedCity, setSelectedCity] = useState(searchParams.get("city") || "");
    const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
    const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");
    const [selectedSort, setSelectedSort] = useState(searchParams.get("sort") || "newest");
    const [page, setPage] = useState(Number(searchParams.get("page")) || 1);

    const selectedCategoryObj = categories.find((c) => c.slug === selectedCategory);

    // Sync filters to URL
    const syncURL = useCallback(() => {
        const params = new URLSearchParams();
        if (query) params.set("q", query);
        if (selectedCategory) params.set("category", selectedCategory);
        if (selectedSubcategory) params.set("subcategory", selectedSubcategory);
        if (selectedCondition) params.set("condition", selectedCondition);
        if (selectedCity) params.set("city", selectedCity);
        if (minPrice) params.set("minPrice", minPrice);
        if (maxPrice) params.set("maxPrice", maxPrice);
        if (selectedSort !== "newest") params.set("sort", selectedSort);
        if (page > 1) params.set("page", String(page));
        const qs = params.toString();
        router.replace(`/browse${qs ? `?${qs}` : ""}`, { scroll: false });
    }, [query, selectedCategory, selectedSubcategory, selectedCondition, selectedCity, minPrice, maxPrice, selectedSort, page, router]);

    // Fetch categories
    useEffect(() => {
        fetch("/api/categories")
            .then((res) => res.json())
            .then((data) => {
                if (Array.isArray(data)) setCategories(data);
            })
            .catch(() => { });
    }, []);

    // Fetch user's favorites
    useEffect(() => {
        if (!isAuthenticated) return;
        fetch("/api/favorites")
            .then((res) => res.json())
            .then((data) => {
                const ids = new Set<string>((data.favorites || []).map((f: any) => f.id));
                setFavoriteIds(ids);
            })
            .catch(() => { });
    }, [isAuthenticated]);

    // Fetch listings
    const fetchListings = useCallback(async () => {
        setIsLoading(true);
        const params = new URLSearchParams();
        if (query) params.set("q", query);
        if (selectedCategory) params.set("category", selectedCategory);
        if (selectedSubcategory) params.set("subcategory", selectedSubcategory);
        if (selectedCondition) params.set("condition", selectedCondition);
        if (selectedCity) params.set("city", selectedCity);
        if (minPrice) params.set("minPrice", String(Number(minPrice) * 100)); // Convert ₹ to paise
        if (maxPrice) params.set("maxPrice", String(Number(maxPrice) * 100));
        params.set("sort", selectedSort);
        params.set("page", String(page));

        try {
            const res = await fetch(`/api/listings?${params}`);
            if (res.ok) {
                const data = await res.json();
                setListings(Array.isArray(data.listings) ? data.listings : []);
                setTotal(data.pagination?.total || 0);
                setTotalPages(data.pagination?.totalPages || 0);
            }
        } catch {
        } finally {
            setIsLoading(false);
        }
    }, [query, selectedCategory, selectedSubcategory, selectedCondition, selectedCity, minPrice, maxPrice, selectedSort, page]);

    useEffect(() => {
        fetchListings();
        syncURL();
    }, [fetchListings, syncURL]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setPage(1);
    };

    const clearFilters = () => {
        setQuery("");
        setSelectedCategory("");
        setSelectedSubcategory("");
        setSelectedCondition("");
        setSelectedCity("");
        setMinPrice("");
        setMaxPrice("");
        setSelectedSort("newest");
        setPage(1);
    };

    const toggleFavorite = async (e: React.MouseEvent, listingId: string) => {
        e.preventDefault();
        if (!isAuthenticated) {
            router.push("/login?callbackUrl=/browse");
            return;
        }
        const isFav = favoriteIds.has(listingId);
        // Optimistic update
        setFavoriteIds((prev) => {
            const next = new Set(prev);
            isFav ? next.delete(listingId) : next.add(listingId);
            return next;
        });
        try {
            await fetch("/api/favorites", {
                method: isFav ? "DELETE" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ listingId }),
            });
        } catch {
            // Revert on error
            setFavoriteIds((prev) => {
                const next = new Set(prev);
                isFav ? next.add(listingId) : next.delete(listingId);
                return next;
            });
        }
    };

    const hasActiveFilters = query || selectedCategory || selectedCondition || selectedCity || minPrice || maxPrice || selectedSubcategory;

    // Active filter tags
    const activeFilters: { key: string; label: string; clear: () => void }[] = [];
    if (query) activeFilters.push({ key: "q", label: `"${query}"`, clear: () => { setQuery(""); setPage(1); } });
    if (selectedCategory) {
        const cat = categories.find((c) => c.slug === selectedCategory);
        activeFilters.push({ key: "cat", label: cat?.name || selectedCategory, clear: () => { setSelectedCategory(""); setSelectedSubcategory(""); setPage(1); } });
    }
    if (selectedSubcategory) {
        const sub = selectedCategoryObj?.subcategories.find((s) => s.slug === selectedSubcategory);
        activeFilters.push({ key: "sub", label: sub?.name || selectedSubcategory, clear: () => { setSelectedSubcategory(""); setPage(1); } });
    }
    if (selectedCondition) {
        const cond = conditionOptions.find((o) => o.value === selectedCondition);
        activeFilters.push({ key: "cond", label: cond?.label || selectedCondition, clear: () => { setSelectedCondition(""); setPage(1); } });
    }
    if (selectedCity) activeFilters.push({ key: "city", label: selectedCity, clear: () => { setSelectedCity(""); setPage(1); } });
    if (minPrice || maxPrice) {
        const label = minPrice && maxPrice ? `₹${minPrice} – ₹${maxPrice}` : minPrice ? `₹${minPrice}+` : `Up to ₹${maxPrice}`;
        activeFilters.push({ key: "price", label, clear: () => { setMinPrice(""); setMaxPrice(""); setPage(1); } });
    }

    // Pagination numbers
    const getPageNumbers = () => {
        const pages: (number | "...")[] = [];
        if (totalPages <= 7) {
            for (let i = 1; i <= totalPages; i++) pages.push(i);
        } else {
            pages.push(1);
            if (page > 3) pages.push("...");
            for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
            if (page < totalPages - 2) pages.push("...");
            pages.push(totalPages);
        }
        return pages;
    };

    return (
        <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950/50">
            <div className="max-w-7xl mx-auto px-4 py-6 lg:py-10">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                    <div>
                        <h1 className="text-2xl font-bold">Browse Listings</h1>
                        <p className="text-sm text-muted-foreground">
                            {total.toLocaleString("en-IN")} {total === 1 ? "item" : "items"} available
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setShowFilters(!showFilters)}
                            className={cn(
                                "px-3 h-9 rounded-lg border text-sm font-medium flex items-center gap-1.5 transition-colors lg:hidden",
                                showFilters && "bg-primary text-white border-primary"
                            )}
                        >
                            <SlidersHorizontal className="w-4 h-4" />
                            Filters
                        </button>
                        <select
                            value={selectedSort}
                            onChange={(e) => { setSelectedSort(e.target.value); setPage(1); }}
                            className="h-9 px-3 rounded-lg border bg-background text-sm cursor-pointer"
                        >
                            {sortOptions.map((opt) => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Active Filter Tags */}
                {activeFilters.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 mb-4">
                        {activeFilters.map((f) => (
                            <button
                                key={f.key}
                                onClick={f.clear}
                                className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors"
                            >
                                {f.label}
                                <X className="w-3 h-3" />
                            </button>
                        ))}
                        <button
                            onClick={clearFilters}
                            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                        >
                            Clear all
                        </button>
                    </div>
                )}

                <div className="flex gap-6">
                    {/* Sidebar Filters */}
                    <div className={cn(
                        "w-64 shrink-0 space-y-4",
                        "hidden lg:block",
                        showFilters && "!block fixed inset-0 z-50 bg-background p-6 lg:relative lg:inset-auto lg:z-auto lg:p-0 overflow-auto"
                    )}>
                        {showFilters && (
                            <div className="flex items-center justify-between mb-4 lg:hidden">
                                <h2 className="font-bold text-lg">Filters</h2>
                                <button onClick={() => setShowFilters(false)}>
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        )}

                        {/* Search */}
                        <form onSubmit={handleSearch}>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <input
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder="Search listings..."
                                    className="w-full h-10 pl-10 pr-4 rounded-xl border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                                />
                            </div>
                        </form>

                        {/* Category */}
                        <div className="rounded-xl border bg-card p-4">
                            <h3 className="text-sm font-semibold mb-2">Category</h3>
                            <div className="space-y-1 max-h-52 overflow-y-auto">
                                <button
                                    onClick={() => { setSelectedCategory(""); setSelectedSubcategory(""); setPage(1); }}
                                    className={cn(
                                        "w-full text-left text-sm px-2 py-1.5 rounded-lg transition-colors",
                                        !selectedCategory ? "bg-primary/10 text-primary font-medium" : "hover:bg-accent"
                                    )}
                                >
                                    All Categories
                                </button>
                                {categories.map((cat) => (
                                    <button
                                        key={cat.slug}
                                        onClick={() => { setSelectedCategory(cat.slug); setSelectedSubcategory(""); setPage(1); }}
                                        className={cn(
                                            "w-full text-left text-sm px-2 py-1.5 rounded-lg transition-colors",
                                            selectedCategory === cat.slug ? "bg-primary/10 text-primary font-medium" : "hover:bg-accent"
                                        )}
                                    >
                                        {cat.name}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Subcategory (shown when category is selected) */}
                        {selectedCategoryObj && selectedCategoryObj.subcategories.length > 0 && (
                            <div className="rounded-xl border bg-card p-4">
                                <h3 className="text-sm font-semibold mb-2">Subcategory</h3>
                                <div className="space-y-1">
                                    <button
                                        onClick={() => { setSelectedSubcategory(""); setPage(1); }}
                                        className={cn(
                                            "w-full text-left text-sm px-2 py-1.5 rounded-lg transition-colors",
                                            !selectedSubcategory ? "bg-primary/10 text-primary font-medium" : "hover:bg-accent"
                                        )}
                                    >
                                        All {selectedCategoryObj.name}
                                    </button>
                                    {selectedCategoryObj.subcategories.map((sub) => (
                                        <button
                                            key={sub.slug}
                                            onClick={() => { setSelectedSubcategory(sub.slug); setPage(1); }}
                                            className={cn(
                                                "w-full text-left text-sm px-2 py-1.5 rounded-lg transition-colors",
                                                selectedSubcategory === sub.slug ? "bg-primary/10 text-primary font-medium" : "hover:bg-accent"
                                            )}
                                        >
                                            {sub.name}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Condition */}
                        <div className="rounded-xl border bg-card p-4">
                            <h3 className="text-sm font-semibold mb-2">Condition</h3>
                            <div className="space-y-1">
                                <button
                                    onClick={() => { setSelectedCondition(""); setPage(1); }}
                                    className={cn(
                                        "w-full text-left text-sm px-2 py-1.5 rounded-lg transition-colors",
                                        !selectedCondition ? "bg-primary/10 text-primary font-medium" : "hover:bg-accent"
                                    )}
                                >
                                    Any Condition
                                </button>
                                {conditionOptions.map((opt) => (
                                    <button
                                        key={opt.value}
                                        onClick={() => { setSelectedCondition(opt.value); setPage(1); }}
                                        className={cn(
                                            "w-full text-left text-sm px-2 py-1.5 rounded-lg transition-colors",
                                            selectedCondition === opt.value ? "bg-primary/10 text-primary font-medium" : "hover:bg-accent"
                                        )}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Price Range */}
                        <div className="rounded-xl border bg-card p-4">
                            <h3 className="text-sm font-semibold mb-2">Price Range (₹)</h3>
                            <div className="flex gap-2 items-center">
                                <div className="relative flex-1">
                                    <IndianRupee className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
                                    <input
                                        type="number"
                                        value={minPrice}
                                        onChange={(e) => { setMinPrice(e.target.value); setPage(1); }}
                                        placeholder="Min"
                                        className="w-full h-8 pl-7 pr-2 rounded-lg border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
                                    />
                                </div>
                                <span className="text-xs text-muted-foreground">–</span>
                                <div className="relative flex-1">
                                    <IndianRupee className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
                                    <input
                                        type="number"
                                        value={maxPrice}
                                        onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
                                        placeholder="Max"
                                        className="w-full h-8 pl-7 pr-2 rounded-lg border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* City */}
                        <div className="rounded-xl border bg-card p-4">
                            <h3 className="text-sm font-semibold mb-2">City</h3>
                            <div className="relative">
                                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <input
                                    value={selectedCity}
                                    onChange={(e) => { setSelectedCity(e.target.value); setPage(1); }}
                                    placeholder="Filter by city..."
                                    className="w-full h-9 pl-10 pr-3 rounded-lg border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                                />
                            </div>
                        </div>

                        {showFilters && (
                            <button
                                onClick={() => setShowFilters(false)}
                                className="w-full py-2.5 bg-primary text-white font-semibold rounded-xl lg:hidden"
                            >
                                Show {total} results
                            </button>
                        )}
                    </div>

                    {/* Listings Grid */}
                    <div className="flex-1">
                        {isLoading ? (
                            <div className="flex items-center justify-center py-20">
                                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                            </div>
                        ) : listings.length === 0 ? (
                            <div className="text-center py-20">
                                <Package className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
                                <h3 className="text-lg font-semibold mb-1">No listings found</h3>
                                <p className="text-sm text-muted-foreground mb-4">
                                    Try adjusting your filters or search term
                                </p>
                                {hasActiveFilters && (
                                    <button onClick={clearFilters} className="text-sm text-primary font-medium hover:underline">
                                        Clear all filters
                                    </button>
                                )}
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {listings.map((listing) => (
                                        <Link
                                            key={listing.id}
                                            href={`/listing/${listing.id}`}
                                            className="group rounded-2xl border bg-card overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
                                        >
                                            <div className="aspect-[4/3] bg-muted relative overflow-hidden">
                                                {listing.images[0] ? (
                                                    <img
                                                        src={listing.images[0].url}
                                                        alt={listing.title}
                                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                                                        <Package className="w-12 h-12" />
                                                    </div>
                                                )}

                                                <div className="absolute top-2 left-2 flex gap-1.5">
                                                    {listing.isPromoted && (
                                                        <span className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-sm">
                                                            <Sparkles className="w-2.5 h-2.5" />
                                                            Sponsored
                                                        </span>
                                                    )}
                                                    <span className={cn(
                                                        "px-2 py-0.5 text-[10px] font-semibold rounded-full",
                                                        conditionColors[listing.condition] || "bg-muted"
                                                    )}>
                                                        {conditionOptions.find((o) => o.value === listing.condition)?.label || listing.condition}
                                                    </span>
                                                </div>

                                                <button
                                                    onClick={(e) => toggleFavorite(e, listing.id)}
                                                    className={cn(
                                                        "absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center transition-all",
                                                        favoriteIds.has(listing.id)
                                                            ? "bg-red-500 text-white shadow-md"
                                                            : "bg-white/80 dark:bg-black/40 text-gray-600 dark:text-gray-300 opacity-0 group-hover:opacity-100 hover:bg-white dark:hover:bg-black/60"
                                                    )}
                                                >
                                                    <Heart className={cn("w-4 h-4", favoriteIds.has(listing.id) && "fill-current")} />
                                                </button>
                                            </div>

                                            <div className="p-4">
                                                <h3 className="text-sm font-semibold line-clamp-2 group-hover:text-primary transition-colors mb-2">
                                                    {listing.title}
                                                </h3>
                                                <p className="text-xl font-extrabold text-primary mb-2">{formatPrice(listing.price)}</p>
                                                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                                    <span className="flex items-center gap-1">
                                                        <MapPin className="w-3 h-3" />
                                                        {listing.city}
                                                    </span>
                                                    <span>{listing.category.name}</span>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="flex items-center justify-center gap-1.5 mt-8">
                                        <button
                                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                                            disabled={page <= 1}
                                            className="w-9 h-9 rounded-lg border flex items-center justify-center hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                        >
                                            <ChevronLeft className="w-4 h-4" />
                                        </button>
                                        {getPageNumbers().map((p, i) =>
                                            p === "..." ? (
                                                <span key={`dots-${i}`} className="w-9 h-9 flex items-center justify-center text-xs text-muted-foreground">
                                                    …
                                                </span>
                                            ) : (
                                                <button
                                                    key={p}
                                                    onClick={() => setPage(p)}
                                                    className={cn(
                                                        "w-9 h-9 rounded-lg text-sm font-medium transition-colors",
                                                        p === page
                                                            ? "bg-primary text-white shadow-sm"
                                                            : "border hover:bg-accent"
                                                    )}
                                                >
                                                    {p}
                                                </button>
                                            )
                                        )}
                                        <button
                                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                            disabled={page >= totalPages}
                                            className="w-9 h-9 rounded-lg border flex items-center justify-center hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                        >
                                            <ChevronRight className="w-4 h-4" />
                                        </button>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import {
    Heart,
    Package,
    Trash2,
    MapPin,
    Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface FavoriteListing {
    favoriteId: string;
    savedAt: string;
    id: string;
    title: string;
    price: number;
    condition: string;
    city: string;
    status: string;
    images: { url: string }[];
    category: { name: string; slug: string };
    seller: {
        id: string;
        image: string | null;
        profile: { displayName: string | null; city: string | null } | null;
    };
}

const conditionLabels: Record<string, string> = {
    LIKE_NEW: "Like New",
    GOOD: "Good",
    FAIR: "Fair",
    POOR: "Poor",
};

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

export default function FavoritesPage() {
    const { isAuthenticated, isLoading: authLoading } = useAuth();
    const router = useRouter();
    const [favorites, setFavorites] = useState<FavoriteListing[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!authLoading && !isAuthenticated) router.push("/login");
    }, [authLoading, isAuthenticated, router]);

    useEffect(() => {
        if (!isAuthenticated) return;
        fetch("/api/favorites")
            .then((res) => res.json())
            .then((data) => setFavorites(data.favorites || []))
            .catch(() => { })
            .finally(() => setIsLoading(false));
    }, [isAuthenticated]);

    const removeFavorite = async (listingId: string) => {
        setFavorites((prev) => prev.filter((f) => f.id !== listingId));
        try {
            await fetch("/api/favorites", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ listingId }),
            });
        } catch {
            // Silently fail — user sees immediate removal
        }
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
            <div className="max-w-6xl mx-auto px-4 py-8 lg:py-12">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                        <Heart className="w-5 h-5 text-red-500" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold">Saved Items</h1>
                        <p className="text-sm text-muted-foreground">{favorites.length} saved</p>
                    </div>
                </div>

                {favorites.length === 0 ? (
                    <div className="text-center py-20 rounded-2xl border bg-card">
                        <Heart className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold mb-1">No saved items</h3>
                        <p className="text-sm text-muted-foreground mb-4">
                            Browse listings and tap the heart icon to save items you love
                        </p>
                        <Link
                            href="/browse"
                            className="inline-flex items-center px-5 h-10 bg-gradient-primary text-white font-semibold rounded-xl shadow-md"
                        >
                            Start Browsing
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {favorites.map((listing) => (
                            <div key={listing.id} className="group rounded-2xl border bg-card overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                                <Link href={`/listing/${listing.id}`}>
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
                                        <div className="absolute top-2 left-2">
                                            <span className={cn(
                                                "px-2 py-0.5 text-[10px] font-semibold rounded-full",
                                                conditionColors[listing.condition] || "bg-muted"
                                            )}>
                                                {conditionLabels[listing.condition] || listing.condition}
                                            </span>
                                        </div>
                                    </div>
                                </Link>

                                <div className="p-4">
                                    <Link href={`/listing/${listing.id}`} className="hover:text-primary transition-colors">
                                        <h3 className="text-sm font-semibold line-clamp-2 mb-2">{listing.title}</h3>
                                    </Link>
                                    <p className="text-xl font-extrabold text-primary mb-2">{formatPrice(listing.price)}</p>
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                                            <MapPin className="w-3 h-3" />
                                            {listing.city}
                                        </span>
                                        <button
                                            onClick={() => removeFavorite(listing.id)}
                                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
                                            title="Remove from saved"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

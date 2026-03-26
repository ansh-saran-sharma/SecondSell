"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
    MapPin,
    Calendar,
    CheckCircle2,
    Star,
    Package,
    ArrowLeft,
    ShieldCheck,
    Loader2,
    UserX,
} from "lucide-react";

interface SellerData {
    id: string;
    displayName: string;
    avatarUrl: string | null;
    bio: string | null;
    city: string | null;
    state: string | null;
    emailVerified: boolean;
    phoneVerified: boolean;
    memberSince: string;
    totalListings: number;
    totalSold: number;
    rating: number;
    reviewCount: number;
}

interface ListingData {
    id: string;
    title: string;
    price: number;
    condition: string;
    city: string;
    image: string | null;
}

function formatPrice(paise: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(paise / 100);
}

function formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
    });
}

export default function SellerProfilePage() {
    const params = useParams();
    const sellerId = params.id as string;

    const [seller, setSeller] = useState<SellerData | null>(null);
    const [listings, setListings] = useState<ListingData[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);

    useEffect(() => {
        if (!sellerId) return;
        setIsLoading(true);

        fetch(`/api/sellers/${sellerId}`)
            .then(async (res) => {
                if (!res.ok) {
                    if (res.status === 404) setNotFound(true);
                    return;
                }
                const data = await res.json();
                setSeller(data.seller);
                setListings(data.listings || []);
            })
            .catch(() => setNotFound(true))
            .finally(() => setIsLoading(false));
    }, [sellerId]);

    if (isLoading) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (notFound || !seller) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center">
                <div className="text-center">
                    <UserX className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h2 className="text-lg font-semibold mb-2">Seller not found</h2>
                    <p className="text-sm text-muted-foreground mb-4">
                        This seller profile doesn&apos;t exist or has been removed.
                    </p>
                    <Link href="/browse" className="text-primary font-medium hover:underline">
                        Back to Browse
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950/50">
            <div className="max-w-6xl mx-auto px-4 py-8 lg:py-12">
                {/* Breadcrumb */}
                <Link
                    href="/browse"
                    className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Browse
                </Link>

                {/* Seller Hero Card */}
                <div className="rounded-2xl border bg-card shadow-sm p-6 sm:p-8 mb-8">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
                        {/* Avatar */}
                        {seller.avatarUrl ? (
                            <img
                                src={seller.avatarUrl}
                                alt={seller.displayName}
                                className="w-20 h-20 rounded-full object-cover border-4 border-primary/20"
                            />
                        ) : (
                            <div className="w-20 h-20 rounded-full bg-gradient-primary flex items-center justify-center text-white text-3xl font-bold shrink-0">
                                {seller.displayName[0]}
                            </div>
                        )}

                        {/* Info */}
                        <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                                <h1 className="text-2xl font-bold">{seller.displayName}</h1>
                                {seller.phoneVerified && seller.emailVerified && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 text-xs font-medium rounded-full">
                                        <ShieldCheck className="w-3 h-3" />
                                        Verified
                                    </span>
                                )}
                            </div>
                            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground mb-3">
                                {seller.city && (
                                    <span className="flex items-center gap-1">
                                        <MapPin className="w-3.5 h-3.5" />
                                        {seller.city}{seller.state ? `, ${seller.state}` : ""}
                                    </span>
                                )}
                                <span className="flex items-center gap-1">
                                    <Calendar className="w-3.5 h-3.5" />
                                    Joined {formatDate(seller.memberSince)}
                                </span>
                            </div>
                            {seller.bio && (
                                <p className="text-sm text-muted-foreground max-w-lg">{seller.bio}</p>
                            )}
                        </div>

                        {/* Stats */}
                        <div className="flex gap-6 sm:gap-8">
                            <div className="text-center">
                                <p className="text-2xl font-bold">{seller.totalSold}</p>
                                <p className="text-xs text-muted-foreground">Items Sold</p>
                            </div>
                            <div className="text-center">
                                <div className="flex items-center gap-1 justify-center">
                                    <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                                    <p className="text-2xl font-bold">{seller.rating > 0 ? seller.rating : "—"}</p>
                                </div>
                                <p className="text-xs text-muted-foreground">{seller.reviewCount} reviews</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Trust Badges */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
                    {[
                        { icon: CheckCircle2, label: "Email Verified", active: seller.emailVerified },
                        { icon: CheckCircle2, label: "Phone Verified", active: seller.phoneVerified },
                        { icon: Package, label: `${seller.totalListings} Total Listings`, active: true },
                        { icon: Star, label: "Top Seller", active: seller.rating >= 4.5 },
                    ].map((badge, i) => (
                        <div
                            key={i}
                            className={`px-4 py-3 rounded-xl border text-center text-xs font-medium ${badge.active
                                    ? "bg-emerald-50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400"
                                    : "bg-muted/50 text-muted-foreground"
                                }`}
                        >
                            <badge.icon className="w-4 h-4 mx-auto mb-1" />
                            {badge.label}
                        </div>
                    ))}
                </div>

                {/* Active Listings */}
                <div>
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold">Active Listings</h2>
                        <span className="text-sm text-muted-foreground">{listings.length} items</span>
                    </div>

                    {listings.length === 0 ? (
                        <div className="rounded-2xl border bg-card p-12 text-center">
                            <Package className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                            <p className="text-sm text-muted-foreground">This seller has no active listings right now.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {listings.map((listing) => (
                                <Link
                                    key={listing.id}
                                    href={`/listing/${listing.id}`}
                                    className="group rounded-2xl border bg-card overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
                                >
                                    <div className="aspect-square bg-muted relative overflow-hidden">
                                        {listing.image ? (
                                            <img
                                                src={listing.image}
                                                alt={listing.title}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                            />
                                        ) : (
                                            <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
                                                <Package className="w-10 h-10" />
                                            </div>
                                        )}
                                        <div className="absolute top-2 left-2">
                                            <span className="px-2 py-0.5 bg-black/60 text-white text-[10px] font-medium rounded-full">
                                                {listing.condition}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="p-3">
                                        <h3 className="text-sm font-medium line-clamp-2 group-hover:text-primary transition-colors">
                                            {listing.title}
                                        </h3>
                                        <div className="flex items-center justify-between mt-2">
                                            <p className="text-base font-bold text-primary">
                                                {formatPrice(listing.price)}
                                            </p>
                                            <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                                                <MapPin className="w-2.5 h-2.5" />
                                                {listing.city}
                                            </span>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

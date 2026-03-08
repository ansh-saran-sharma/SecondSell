"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
    ArrowLeft,
    MapPin,
    Calendar,
    Eye,
    Shield,
    ShieldCheck,
    Heart,
    Share2,
    MessageCircle,
    Package,
    ChevronLeft,
    ChevronRight,
    Loader2,
    Star,
    CreditCard,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";

interface ListingData {
    id: string;
    title: string;
    description: string;
    price: number;
    condition: string;
    city: string;
    state: string | null;
    pincode: string;
    viewsCount: number;
    createdAt: string;
    status: string;
    category: { id: string; name: string; slug: string };
    subcategory: { id: string; name: string; slug: string } | null;
    images: { id: string; url: string; isPrimary: boolean; position: number }[];
    seller: {
        id: string;
        email: string;
        image: string | null;
        phoneVerified: boolean;
        createdAt: string;
        profile: {
            displayName: string | null;
            city: string | null;
            state: string | null;
            avatarUrl: string | null;
            bio: string | null;
        } | null;
    };
}

const conditionLabels: Record<string, { label: string; color: string }> = {
    LIKE_NEW: { label: "Like New", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
    GOOD: { label: "Good", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
    FAIR: { label: "Fair", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
    POOR: { label: "Poor", color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
};

function formatPrice(paise: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(paise / 100);
}

function timeAgo(dateStr: string): string {
    const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
    if (seconds < 60) return "Just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d ago`;
    return new Date(dateStr).toLocaleDateString("en-IN");
}

export default function ListingDetailPage() {
    const { id } = useParams();
    const router = useRouter();
    const { user } = useAuth();
    const [listing, setListing] = useState<ListingData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [currentImage, setCurrentImage] = useState(0);
    const [isFavorited, setIsFavorited] = useState(false);

    useEffect(() => {
        if (!id) return;
        fetch(`/api/listings/${id}`)
            .then((res) => {
                if (!res.ok) throw new Error("Not found");
                return res.json();
            })
            .then((data) => setListing(data))
            .catch(() => router.push("/browse"))
            .finally(() => setIsLoading(false));
    }, [id, router]);

    if (isLoading) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!listing) return null;

    const cond = conditionLabels[listing.condition] || { label: listing.condition, color: "bg-muted" };
    const seller = listing.seller;
    const sellerName = seller.profile?.displayName || "Seller";
    const isOwner = user?.id === seller.id;

    return (
        <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950/50">
            <div className="max-w-6xl mx-auto px-4 py-6 lg:py-10">
                {/* Breadcrumb */}
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                    <Link href="/browse" className="hover:text-foreground flex items-center gap-1 transition-colors">
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Browse
                    </Link>
                    <span>/</span>
                    <Link href={`/browse?category=${listing.category.slug}`} className="hover:text-foreground transition-colors">
                        {listing.category.name}
                    </Link>
                    {listing.subcategory && (
                        <>
                            <span>/</span>
                            <span>{listing.subcategory.name}</span>
                        </>
                    )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8">
                    {/* Image Gallery — 3 cols */}
                    <div className="lg:col-span-3">
                        <div className="rounded-2xl overflow-hidden border bg-card">
                            {/* Main Image */}
                            <div className="relative aspect-[4/3] bg-muted">
                                {listing.images.length > 0 ? (
                                    <img
                                        src={listing.images[currentImage]?.url || ""}
                                        alt={listing.title}
                                        className="w-full h-full object-contain"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                                        <Package className="w-16 h-16" />
                                    </div>
                                )}

                                {/* Nav arrows */}
                                {listing.images.length > 1 && (
                                    <>
                                        <button
                                            onClick={() => setCurrentImage((p) => (p - 1 + listing.images.length) % listing.images.length)}
                                            className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60 transition-colors"
                                        >
                                            <ChevronLeft className="w-5 h-5" />
                                        </button>
                                        <button
                                            onClick={() => setCurrentImage((p) => (p + 1) % listing.images.length)}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60 transition-colors"
                                        >
                                            <ChevronRight className="w-5 h-5" />
                                        </button>
                                    </>
                                )}

                                {/* Image counter */}
                                {listing.images.length > 1 && (
                                    <span className="absolute bottom-3 right-3 px-2.5 py-1 bg-black/50 text-white text-xs font-medium rounded-full">
                                        {currentImage + 1} / {listing.images.length}
                                    </span>
                                )}

                                {/* Top-right badges */}
                                <div className="absolute top-3 left-3 flex gap-2">
                                    <span className={cn("px-2.5 py-1 text-xs font-semibold rounded-full", cond.color)}>
                                        {cond.label}
                                    </span>
                                </div>
                            </div>

                            {/* Thumbnails */}
                            {listing.images.length > 1 && (
                                <div className="flex gap-2 p-3 overflow-x-auto">
                                    {listing.images.map((img, i) => (
                                        <button
                                            key={img.id}
                                            onClick={() => setCurrentImage(i)}
                                            className={cn(
                                                "w-16 h-16 rounded-lg overflow-hidden border-2 shrink-0 transition-all",
                                                i === currentImage ? "border-primary shadow-md" : "border-transparent opacity-60 hover:opacity-100"
                                            )}
                                        >
                                            <img src={img.url} alt="" className="w-full h-full object-cover" />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Description */}
                        <div className="mt-6 rounded-2xl border bg-card p-6">
                            <h2 className="font-bold text-base mb-3">Description</h2>
                            <p className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed">
                                {listing.description}
                            </p>
                        </div>
                    </div>

                    {/* Right Sidebar — 2 cols */}
                    <div className="lg:col-span-2 space-y-4">
                        {/* Price & Title Card */}
                        <div className="rounded-2xl border bg-card p-6">
                            <h1 className="text-xl font-bold leading-tight mb-3">{listing.title}</h1>
                            <p className="text-3xl font-extrabold text-primary mb-4">{formatPrice(listing.price)}</p>

                            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground mb-5">
                                <span className="flex items-center gap-1">
                                    <MapPin className="w-3 h-3" />
                                    {listing.city}{listing.state ? `, ${listing.state}` : ""}
                                </span>
                                <span className="flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    {timeAgo(listing.createdAt)}
                                </span>
                                <span className="flex items-center gap-1">
                                    <Eye className="w-3 h-3" />
                                    {listing.viewsCount} views
                                </span>
                            </div>

                            {!isOwner && (
                                <div className="space-y-2.5">
                                    <Link
                                        href={`/checkout?listing=${listing.id}`}
                                        className="w-full h-12 bg-gradient-primary text-white font-bold rounded-xl shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all flex items-center justify-center gap-2"
                                    >
                                        <CreditCard className="w-5 h-5" />
                                        Buy Now · {formatPrice(listing.price)}
                                    </Link>
                                    <button className="w-full h-10 border rounded-xl font-medium text-sm flex items-center justify-center gap-2 hover:bg-accent transition-all">
                                        <MessageCircle className="w-4 h-4" />
                                        Contact Seller
                                    </button>
                                    <div className="grid grid-cols-2 gap-2.5">
                                        <button
                                            onClick={() => setIsFavorited(!isFavorited)}
                                            className={cn(
                                                "h-10 rounded-xl border font-medium text-sm flex items-center justify-center gap-1.5 transition-all",
                                                isFavorited ? "bg-red-50 border-red-200 text-red-600 dark:bg-red-900/20 dark:border-red-800" : "hover:bg-accent"
                                            )}
                                        >
                                            <Heart className={cn("w-4 h-4", isFavorited && "fill-current")} />
                                            {isFavorited ? "Saved" : "Save"}
                                        </button>
                                        <button className="h-10 rounded-xl border font-medium text-sm flex items-center justify-center gap-1.5 hover:bg-accent transition-all">
                                            <Share2 className="w-4 h-4" />
                                            Share
                                        </button>
                                    </div>
                                </div>
                            )}

                            {isOwner && (
                                <div className="space-y-2.5">
                                    <Link
                                        href={`/dashboard/listings`}
                                        className="w-full h-12 bg-gradient-primary text-white font-bold rounded-xl shadow-lg flex items-center justify-center gap-2"
                                    >
                                        Manage Listing
                                    </Link>
                                </div>
                            )}
                        </div>

                        {/* Seller Card */}
                        <div className="rounded-2xl border bg-card p-5">
                            <Link href={`/seller/${seller.id}`} className="flex items-center gap-3 group mb-4">
                                {seller.profile?.avatarUrl || seller.image ? (
                                    <img
                                        src={seller.profile?.avatarUrl || seller.image || ""}
                                        alt={sellerName}
                                        className="w-12 h-12 rounded-full object-cover border-2 border-primary/20"
                                    />
                                ) : (
                                    <div className="w-12 h-12 rounded-full bg-gradient-primary flex items-center justify-center text-white font-bold text-lg">
                                        {sellerName[0]}
                                    </div>
                                )}
                                <div>
                                    <div className="flex items-center gap-1.5">
                                        <span className="font-semibold group-hover:text-primary transition-colors">{sellerName}</span>
                                        {seller.phoneVerified && <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />}
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        {seller.profile?.city ? `${seller.profile.city}` : ""} · Member since{" "}
                                        {new Date(seller.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
                                    </p>
                                </div>
                            </Link>

                            <Link
                                href={`/seller/${seller.id}`}
                                className="block w-full text-center text-sm font-medium py-2 border rounded-xl hover:bg-accent transition-colors"
                            >
                                View All Listings
                            </Link>
                        </div>

                        {/* Safety Tips */}
                        <div className="rounded-2xl border bg-amber-50/50 dark:bg-amber-950/10 border-amber-200 dark:border-amber-800 p-5">
                            <h3 className="font-semibold text-sm mb-2 flex items-center gap-1.5 text-amber-800 dark:text-amber-400">
                                <Shield className="w-4 h-4" />
                                Safety First
                            </h3>
                            <ul className="text-xs text-amber-700 dark:text-amber-500 space-y-1.5">
                                <li>• Always use SecondSell's escrow payment</li>
                                <li>• Inspect items before confirming delivery</li>
                                <li>• Never share OTPs or login details</li>
                                <li>• Report suspicious listings immediately</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

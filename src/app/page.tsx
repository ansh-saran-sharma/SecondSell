import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { unstable_cache } from "next/cache";
import {
    ArrowRight,
    Shield,
    Truck,
    Sparkles,
    TrendingUp,
    Star,
    Smartphone,
    Sofa,
    Shirt,
    BookOpen,
    Dumbbell,
    Gamepad2,
    Car,
    Crown,
    Music,
    Package,
    ChevronRight,
    MapPin,
    Eye,
} from "lucide-react";

const categories = [
    { name: "Electronics", slug: "electronics", icon: Smartphone, count: "12.4K", color: "from-blue-500 to-cyan-400" },
    { name: "Furniture & Home", slug: "furniture-home", icon: Sofa, count: "8.2K", color: "from-amber-500 to-orange-400" },
    { name: "Clothing", slug: "clothing-accessories", icon: Shirt, count: "15.1K", color: "from-pink-500 to-rose-400" },
    { name: "Books & Media", slug: "books-stationery-media", icon: BookOpen, count: "6.8K", color: "from-emerald-500 to-teal-400" },
    { name: "Sports", slug: "sports-outdoors", icon: Dumbbell, count: "4.3K", color: "from-violet-500 to-purple-400" },
    { name: "Toys & Games", slug: "toys-games", icon: Gamepad2, count: "3.9K", color: "from-red-500 to-pink-400" },
    { name: "Vehicles", slug: "vehicles-parts", icon: Car, count: "2.1K", color: "from-slate-600 to-slate-400" },
    { name: "Collectibles", slug: "collectibles-antiques", icon: Crown, count: "1.8K", color: "from-yellow-500 to-amber-400" },
    { name: "Musical Instruments", slug: "musical-instruments", icon: Music, count: "1.2K", color: "from-indigo-500 to-blue-400" },
    { name: "Others", slug: "others", icon: Package, count: "5.6K", color: "from-gray-500 to-gray-400" },
];

// Fetch featured listings server-side
async function getFeaturedListings() {
    try {
        // Promoted listings first
        const promoted = await prisma.listing.findMany({
            where: {
                status: "ACTIVE",
                deletedAt: null,
                isPromoted: true,
                promotedUntil: { gt: new Date() },
            },
            orderBy: { promotedRankBoost: "desc" },
            take: 8,
            include: {
                category: { select: { name: true } },
                images: { orderBy: { position: "asc" }, take: 1 },
            },
        });

        const promotedIds = promoted.map((p) => p.id);
        const remaining = 8 - promoted.length;

        const popular = remaining > 0
            ? await prisma.listing.findMany({
                where: {
                    status: "ACTIVE",
                    deletedAt: null,
                    id: { notIn: promotedIds.length ? promotedIds : undefined },
                },
                orderBy: { viewsCount: "desc" },
                take: remaining,
                include: {
                    category: { select: { name: true } },
                    images: { orderBy: { position: "asc" }, take: 1 },
                },
            })
            : [];

        return [
            ...promoted.map((l) => ({ ...l, isPromoted: true })),
            ...popular.map((l) => ({ ...l, isPromoted: false })),
        ];
    } catch {
        return [];
    }
}

// Fetch featured reviews (cached for 1 hour for performance)
const getFeaturedReviews = unstable_cache(
    async () => {
        try {
            return await prisma.review.findMany({
                where: { isFeatured: true },
                orderBy: { createdAt: "desc" },
                take: 3,
            });
        } catch {
            return [];
        }
    },
    ["featured-reviews"],
    { revalidate: 3600 }
);

// Fallback demo listings (shown when DB is empty)
const demoListings = [
    { id: "1", title: "iPhone 14 Pro Max 256GB — Deep Purple", price: 6499900, image: "https://images.unsplash.com/photo-1678685888221-cda773a3dcdb?w=400&h=300&fit=crop", condition: "LIKE_NEW", city: "Mumbai", views: 342, isPromoted: true },
    { id: "2", title: "IKEA KALLAX Shelf Unit — White", price: 459900, image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400&h=300&fit=crop", condition: "GOOD", city: "Bangalore", views: 128, isPromoted: false },
    { id: "3", title: "Sony WH-1000XM5 Headphones", price: 1899900, image: "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=400&h=300&fit=crop", condition: "LIKE_NEW", city: "Delhi", views: 256, isPromoted: true },
    { id: "4", title: "Royal Enfield Classic 350 — Chrome", price: 12500000, image: "https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=400&h=300&fit=crop", condition: "GOOD", city: "Pune", views: 512, isPromoted: false },
    { id: "5", title: "MacBook Air M2 — Midnight, 16GB", price: 7899900, image: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=400&h=300&fit=crop", condition: "LIKE_NEW", city: "Hyderabad", views: 198, isPromoted: false },
    { id: "6", title: "Yamaha FG800 Acoustic Guitar", price: 1200000, image: "https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=400&h=300&fit=crop", condition: "GOOD", city: "Chennai", views: 89, isPromoted: false },
    { id: "7", title: "PS5 Digital Edition + 3 Games", price: 3499900, image: "https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=400&h=300&fit=crop", condition: "GOOD", city: "Kolkata", views: 445, isPromoted: true },
    { id: "8", title: "Herman Miller Aeron Chair — Size B", price: 4500000, image: "https://images.unsplash.com/photo-1592078615290-033ee584e267?w=400&h=300&fit=crop", condition: "FAIR", city: "Gurgaon", views: 167, isPromoted: false },
];

const conditionBadge: Record<string, { label: string; class: string }> = {
    LIKE_NEW: { label: "Like New", class: "bg-emerald-100 text-emerald-700" },
    GOOD: { label: "Good", class: "bg-blue-100 text-blue-700" },
    FAIR: { label: "Fair", class: "bg-amber-100 text-amber-700" },
    POOR: { label: "Poor", class: "bg-red-100 text-red-700" },
};

function formatPrice(paise: number): string {
    const rupees = paise / 100;
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(rupees);
}

export default async function HomePage() {
    const dbListings = await getFeaturedListings();
    const dbReviews = await getFeaturedReviews();
    const useDemoData = dbListings.length === 0;

    // Map DB listings to display format
    const featuredListings = useDemoData
        ? demoListings
        : dbListings.map((l: any) => ({
            id: l.id,
            title: l.title,
            price: l.price,
            image: l.images?.[0]?.url || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=300&fit=crop",
            condition: l.condition,
            city: l.city,
            views: l.viewsCount || 0,
            isPromoted: l.isPromoted,
        }));

    return (
        <div className="min-h-screen">
            {/* ============================================================
          HERO SECTION
          ============================================================ */}
            <section className="relative overflow-hidden bg-gradient-to-br from-orange-50 via-white to-amber-50 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900">
                {/* Background decoration */}
                <div className="absolute inset-0 overflow-hidden">
                    <div className="absolute -top-40 -right-40 w-80 h-80 bg-orange-200/30 dark:bg-orange-900/10 rounded-full blur-3xl" />
                    <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-amber-200/30 dark:bg-amber-900/10 rounded-full blur-3xl" />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-orange-100/20 dark:bg-orange-900/5 rounded-full blur-3xl" />
                </div>

                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-28">
                    <div className="text-center max-w-4xl mx-auto">
                        {/* Badge */}
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-100 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 text-sm font-medium mb-6 animate-fade-in">
                            <Sparkles className="w-4 h-4" />
                            AI-powered listings • Escrow-protected payments
                        </div>

                        {/* Heading */}
                        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight mb-6 animate-slide-up">
                            Buy & Sell Pre-Owned
                            <br />
                            <span className="text-gradient">Goods in India</span>
                        </h1>

                        {/* Subtitle */}
                        <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 animate-slide-up" style={{ animationDelay: "0.1s" }}>
                            India&rsquo;s trusted C2C marketplace. Upload a photo, get an AI-generated listing,
                            sell instantly with escrow protection. No middlemen, no hassle.
                        </p>

                        {/* CTA Buttons */}
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up" style={{ animationDelay: "0.2s" }}>
                            <Link
                                href="/browse"
                                className="inline-flex items-center gap-2 px-8 py-3.5 bg-gradient-primary text-white font-semibold rounded-2xl shadow-lg shadow-orange-500/25 hover:shadow-xl hover:shadow-orange-500/30 transition-all duration-300 hover:-translate-y-0.5"
                            >
                                Start Browsing
                                <ArrowRight className="w-5 h-5" />
                            </Link>
                            <Link
                                href="/sell"
                                className="inline-flex items-center gap-2 px-8 py-3.5 border-2 border-foreground/20 font-semibold rounded-2xl hover:bg-accent transition-all duration-300"
                            >
                                Sell an Item
                                <Sparkles className="w-5 h-5" />
                            </Link>
                        </div>

                        {/* Stats */}
                        <div className="flex items-center justify-center gap-8 sm:gap-12 mt-12 animate-slide-up" style={{ animationDelay: "0.3s" }}>
                            <div className="text-center">
                                <p className="text-2xl sm:text-3xl font-bold">50K+</p>
                                <p className="text-sm text-muted-foreground">Active Listings</p>
                            </div>
                            <div className="w-px h-10 bg-border" />
                            <div className="text-center">
                                <p className="text-2xl sm:text-3xl font-bold">25K+</p>
                                <p className="text-sm text-muted-foreground">Happy Users</p>
                            </div>
                            <div className="w-px h-10 bg-border" />
                            <div className="text-center">
                                <p className="text-2xl sm:text-3xl font-bold">₹2Cr+</p>
                                <p className="text-sm text-muted-foreground">Items Sold</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ============================================================
          CATEGORIES GRID
          ============================================================ */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h2 className="text-2xl sm:text-3xl font-bold">Browse Categories</h2>
                        <p className="text-muted-foreground mt-1">Find exactly what you&rsquo;re looking for</p>
                    </div>
                    <Link
                        href="/browse"
                        className="hidden sm:flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                    >
                        View All <ChevronRight className="w-4 h-4" />
                    </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 stagger-children">
                    {categories.map((cat) => {
                        const Icon = cat.icon;
                        return (
                            <Link
                                key={cat.slug}
                                href={`/browse?category=${cat.slug}`}
                                className="group relative rounded-2xl border bg-card p-4 sm:p-5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300 hover:-translate-y-1"
                            >
                                <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br ${cat.color} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-300`}>
                                    <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                                </div>
                                <h3 className="font-semibold text-sm sm:text-base">{cat.name}</h3>
                                <p className="text-xs text-muted-foreground mt-0.5">{cat.count} listings</p>
                            </Link>
                        );
                    })}
                </div>
            </section>

            {/* ============================================================
          FEATURED LISTINGS
          ============================================================ */}
            <section className="bg-gray-50/50 dark:bg-gray-950/50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h2 className="text-2xl sm:text-3xl font-bold">Featured Listings</h2>
                            <p className="text-muted-foreground mt-1">Trending items near you</p>
                        </div>
                        <Link
                            href="/browse"
                            className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                        >
                            See All <ChevronRight className="w-4 h-4" />
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 stagger-children">
                        {featuredListings.map((listing) => (
                            <Link
                                key={listing.id}
                                href={`/listing/${listing.id}`}
                                className="group rounded-2xl border bg-card overflow-hidden hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 hover:-translate-y-1"
                            >
                                {/* Image */}
                                <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                                    <img
                                        src={listing.image}
                                        alt={listing.title}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    />
                                    {/* Badges */}
                                    <div className="absolute top-2 left-2 flex gap-1.5">
                                        {listing.isPromoted && (
                                            <span className="badge-sponsored">Sponsored</span>
                                        )}
                                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${conditionBadge[listing.condition].class}`}>
                                            {conditionBadge[listing.condition].label}
                                        </span>
                                    </div>
                                </div>

                                {/* Content */}
                                <div className="p-4">
                                    <h3 className="font-semibold text-sm line-clamp-2 group-hover:text-primary transition-colors">
                                        {listing.title}
                                    </h3>
                                    <p className="text-lg font-bold mt-2 text-gradient">
                                        {formatPrice(listing.price)}
                                    </p>
                                    <div className="flex items-center justify-between mt-3 text-xs text-muted-foreground">
                                        <span className="flex items-center gap-1">
                                            <MapPin className="w-3 h-3" />
                                            {listing.city}
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <Eye className="w-3 h-3" />
                                            {listing.views} views
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* ============================================================
          HOW IT WORKS
          ============================================================ */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
                <div className="text-center mb-12">
                    <h2 className="text-2xl sm:text-3xl font-bold">How SecondSell Works</h2>
                    <p className="text-muted-foreground mt-2 max-w-xl mx-auto">
                        Sell your pre-owned items in minutes with AI-powered listings and secure escrow payments.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 stagger-children">
                    {[
                        {
                            step: "01",
                            title: "Snap & List",
                            desc: "Take a photo of your item. Our AI instantly generates a title, description, and fair price suggestion.",
                            icon: Sparkles,
                            color: "from-blue-500 to-cyan-400",
                        },
                        {
                            step: "02",
                            title: "Sell with Confidence",
                            desc: "Buyer pays via UPI, cards, or wallets. Funds are held in secure escrow until the item is delivered.",
                            icon: Shield,
                            color: "from-emerald-500 to-teal-400",
                        },
                        {
                            step: "03",
                            title: "Ship & Get Paid",
                            desc: "We auto-book a courier, generate labels, and track delivery. You get paid directly to your bank account.",
                            icon: Truck,
                            color: "from-violet-500 to-purple-400",
                        },
                    ].map((item) => {
                        const Icon = item.icon;
                        return (
                            <div
                                key={item.step}
                                className="relative group text-center p-8 rounded-2xl border bg-card hover:shadow-lg hover:shadow-primary/5 transition-all duration-300"
                            >
                                <div className="absolute top-4 right-4 text-6xl font-black text-gray-100 dark:text-gray-800 select-none">
                                    {item.step}
                                </div>
                                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center mx-auto mb-5 group-hover:scale-110 transition-transform duration-300`}>
                                    <Icon className="w-7 h-7 text-white" />
                                </div>
                                <h3 className="text-lg font-bold mb-2">{item.title}</h3>
                                <p className="text-sm text-muted-foreground leading-relaxed">
                                    {item.desc}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* ============================================================
          TRUST INDICATORS
          ============================================================ */}
            <section className="bg-gray-950 text-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
                    <div className="text-center mb-12">
                        <h2 className="text-2xl sm:text-3xl font-bold">Why Choose SecondSell?</h2>
                        <p className="text-gray-400 mt-2">Built for India. Built for trust.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 stagger-children">
                        {[
                            {
                                icon: Shield,
                                title: "Escrow Protection",
                                desc: "Every payment is held safely until the buyer confirms delivery. Zero fraud risk.",
                            },
                            {
                                icon: Sparkles,
                                title: "AI-Powered Listings",
                                desc: "Upload a photo and our AI writes the perfect listing. No effort required.",
                            },
                            {
                                icon: Truck,
                                title: "Pan-India Shipping",
                                desc: "We partner with 10+ couriers via Shiprocket. Doorstep pickup, live tracking.",
                            },
                            {
                                icon: TrendingUp,
                                title: "Fair Pricing",
                                desc: "AI suggests market-fair prices. No overpricing, no undercutting.",
                            },
                        ].map((item) => {
                            const Icon = item.icon;
                            return (
                                <div
                                    key={item.title}
                                    className="p-6 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all duration-300"
                                >
                                    <Icon className="w-8 h-8 text-orange-400 mb-4" />
                                    <h3 className="font-semibold text-lg mb-2">{item.title}</h3>
                                    <p className="text-sm text-gray-400 leading-relaxed">{item.desc}</p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* ============================================================
          CTA SECTION
          ============================================================ */}
            <section className="relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-orange-500 to-amber-500" />
                <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4xIj48cGF0aCBkPSJNMzYgMzRoLTJ2LTRoMnY0em0wLTZ2LTRoLTJ2NGgyem0tNiA2aC00djJoNHYtMnptMC02aDR2LTJoLTR2MnoiLz48L2c+PC9nPjwvc3ZnPg==')] opacity-30" />

                <div className="relative max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
                    <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">
                        Ready to Declutter?
                    </h2>
                    <p className="text-lg text-white/80 mb-8 max-w-2xl mx-auto">
                        Join thousands of Indians buying and selling pre-owned goods safely.
                        List your first item in under a minute.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <Link
                            href="/sell"
                            className="inline-flex items-center gap-2 px-8 py-3.5 bg-white text-orange-600 font-semibold rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
                        >
                            Start Selling — It&rsquo;s Free
                            <ArrowRight className="w-5 h-5" />
                        </Link>
                        <Link
                            href="/browse"
                            className="inline-flex items-center gap-2 px-8 py-3.5 border-2 border-white/40 text-white font-semibold rounded-2xl hover:bg-white/10 transition-all duration-300"
                        >
                            Browse Deals
                        </Link>
                    </div>
                </div>
            </section>

            {/* ============================================================
          TESTIMONIALS
          ============================================================ */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
                <div className="text-center mb-12">
                    <h2 className="text-2xl sm:text-3xl font-bold">What Our Users Say</h2>
                    <p className="text-muted-foreground mt-2">Real stories from real sellers and buyers</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 stagger-children">
                    {dbReviews.length > 0 ? (
                        dbReviews.map((review: any) => (
                            <div
                                key={review.id}
                                className="p-6 rounded-2xl border bg-card hover:shadow-lg transition-all duration-300"
                            >
                                <div className="flex gap-1 mb-4">
                                    {Array.from({ length: review.rating }).map((_, i) => (
                                        <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                                    ))}
                                </div>
                                <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                                    &ldquo;{review.text}&rdquo;
                                </p>
                                <div>
                                    <p className="font-semibold text-sm">{review.name}</p>
                                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                        <MapPin className="w-3 h-3" />
                                        {review.city || "India"}
                                    </p>
                                </div>
                            </div>
                        ))
                    ) : (
                        [
                            {
                                name: "Priya Sharma",
                                city: "Mumbai",
                                text: "Sold my old MacBook in 2 days! The AI listed it perfectly and the escrow gave the buyer confidence. Got ₹45,000 directly in my bank.",
                                rating: 5,
                            },
                            {
                                name: "Rahul Verma",
                                city: "Delhi",
                                text: "Found a barely-used PS5 for ₹30K. The condition was exactly as described. Shipping was fast and I had 7 days to verify. Absolutely love this platform!",
                                rating: 5,
                            },
                            {
                                name: "Ananya Patel",
                                city: "Bangalore",
                                text: "I've sold 15+ items on SecondSell. The AI description feature saves me so much time. Just snap a photo and it does the rest. Highly recommend!",
                                rating: 5,
                            },
                        ].map((review) => (
                            <div
                                key={review.name}
                                className="p-6 rounded-2xl border bg-card hover:shadow-lg transition-all duration-300"
                            >
                                <div className="flex gap-1 mb-4">
                                    {Array.from({ length: review.rating }).map((_, i) => (
                                        <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                                    ))}
                                </div>
                                <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                                    &ldquo;{review.text}&rdquo;
                                </p>
                                <div>
                                    <p className="font-semibold text-sm">{review.name}</p>
                                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                        <MapPin className="w-3 h-3" />
                                        {review.city}
                                    </p>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </section>
        </div>
    );
}

"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import {
    Search,
    Menu,
    X,
    User,
    Plus,
    ShoppingBag,
    Bell,
    ChevronDown,
    LogOut,
    Settings,
    Package,
    LayoutDashboard,
    Smartphone,
    Sofa,
    Shirt,
    BookOpen,
    Dumbbell,
    Gamepad2,
    Car,
    Crown,
    Music,
    Package as PackageIcon,
    AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";

const categories = [
    { name: "Electronics", slug: "electronics", icon: Smartphone },
    { name: "Furniture & Home", slug: "furniture-home", icon: Sofa },
    { name: "Clothing", slug: "clothing-accessories", icon: Shirt },
    { name: "Books & Media", slug: "books-stationery-media", icon: BookOpen },
    { name: "Sports", slug: "sports-outdoors", icon: Dumbbell },
    { name: "Toys & Games", slug: "toys-games", icon: Gamepad2 },
    { name: "Vehicles", slug: "vehicles-parts", icon: Car },
    { name: "Collectibles", slug: "collectibles-antiques", icon: Crown },
    { name: "Music", slug: "musical-instruments", icon: Music },
    { name: "Others", slug: "others", icon: PackageIcon },
];

export function Header() {
    const { user, isAuthenticated, isLoading, logout } = useAuth();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isSearchFocused, setIsSearchFocused] = useState(false);
    const [isCategoryOpen, setIsCategoryOpen] = useState(false);
    const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
    const [isNotifOpen, setIsNotifOpen] = useState(false);
    const [notifications, setNotifications] = useState<any[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);

    const fetchNotifications = useCallback(async () => {
        if (!isAuthenticated) return;
        try {
            const res = await fetch("/api/notifications?limit=8");
            if (res.ok) {
                const data = await res.json();
                setNotifications(data.notifications || []);
                setUnreadCount(data.unreadCount || 0);
            }
        } catch { }
    }, [isAuthenticated]);

    useEffect(() => {
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 30000);
        return () => clearInterval(interval);
    }, [fetchNotifications]);

    const handleMarkAllRead = async () => {
        await fetch("/api/notifications", { method: "PATCH" });
        setUnreadCount(0);
        setNotifications((prev) => prev.map((n) => ({ ...n, readAt: new Date().toISOString() })));
    };

    return (
        <>
            <header className="sticky top-0 z-50 glass border-b border-border/50">
                {/* Top bar */}
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16 gap-4">
                        {/* Logo */}
                        <Link href="/" className="flex items-center gap-2 shrink-0">
                            <div className="w-9 h-9 rounded-xl bg-gradient-primary flex items-center justify-center">
                                <ShoppingBag className="w-5 h-5 text-white" />
                            </div>
                            <span className="text-xl font-bold hidden sm:block">
                                Second<span className="text-gradient">Sell</span>
                            </span>
                        </Link>

                        {/* Search Bar — Desktop */}
                        <div className="hidden md:flex flex-1 max-w-xl mx-4">
                            <div
                                className={cn(
                                    "relative w-full transition-all duration-300",
                                    isSearchFocused && "scale-[1.02]"
                                )}
                            >
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <input
                                    type="text"
                                    placeholder="Search for phones, furniture, books..."
                                    className={cn(
                                        "w-full h-10 pl-10 pr-4 rounded-xl border bg-background/80",
                                        "text-sm placeholder:text-muted-foreground",
                                        "focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary",
                                        "transition-all duration-300"
                                    )}
                                    onFocus={() => setIsSearchFocused(true)}
                                    onBlur={() => setIsSearchFocused(false)}
                                />
                            </div>
                        </div>

                        {/* Desktop Nav */}
                        <nav className="hidden md:flex items-center gap-1">
                            {/* Categories Dropdown */}
                            <div className="relative">
                                <button
                                    onClick={() => setIsCategoryOpen(!isCategoryOpen)}
                                    className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-foreground/80 hover:text-foreground rounded-lg hover:bg-accent transition-colors"
                                >
                                    Browse
                                    <ChevronDown
                                        className={cn(
                                            "w-4 h-4 transition-transform duration-200",
                                            isCategoryOpen && "rotate-180"
                                        )}
                                    />
                                </button>

                                {isCategoryOpen && (
                                    <>
                                        <div
                                            className="fixed inset-0 z-10"
                                            onClick={() => setIsCategoryOpen(false)}
                                        />
                                        <div className="absolute top-full right-0 mt-2 w-64 rounded-xl border bg-popover shadow-xl z-20 overflow-hidden animate-fade-in">
                                            <div className="p-2">
                                                {categories.map((cat) => {
                                                    const Icon = cat.icon;
                                                    return (
                                                        <Link
                                                            key={cat.slug}
                                                            href={`/browse/${cat.slug}`}
                                                            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm hover:bg-accent transition-colors"
                                                            onClick={() => setIsCategoryOpen(false)}
                                                        >
                                                            <Icon className="w-4 h-4 text-primary" />
                                                            {cat.name}
                                                        </Link>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>

                            <Link
                                href="/sell"
                                className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-gradient-primary rounded-xl hover:opacity-90 transition-opacity shadow-md shadow-primary/20"
                            >
                                <Plus className="w-4 h-4" />
                                Sell
                            </Link>

                            <ThemeToggle />

                            {isAuthenticated && (
                                <div className="relative">
                                    <button
                                        onClick={() => setIsNotifOpen(!isNotifOpen)}
                                        className="p-2 rounded-lg hover:bg-accent transition-colors relative"
                                    >
                                        <Bell className="w-5 h-5 text-foreground/70" />
                                        {unreadCount > 0 && (
                                            <span className="absolute top-1 right-1 min-w-[14px] h-[14px] bg-red-500 rounded-full text-[10px] text-white font-bold flex items-center justify-center px-0.5">
                                                {unreadCount > 9 ? "9+" : unreadCount}
                                            </span>
                                        )}
                                    </button>

                                    {isNotifOpen && (
                                        <>
                                            <div className="fixed inset-0 z-10" onClick={() => setIsNotifOpen(false)} />
                                            <div className="absolute top-full right-0 mt-2 w-80 rounded-xl border bg-popover shadow-xl z-20 overflow-hidden animate-fade-in">
                                                <div className="px-4 py-3 border-b flex items-center justify-between">
                                                    <h3 className="font-semibold text-sm">Notifications</h3>
                                                    {unreadCount > 0 && (
                                                        <button onClick={handleMarkAllRead} className="text-xs text-primary hover:underline">Mark all read</button>
                                                    )}
                                                </div>
                                                <div className="max-h-80 overflow-y-auto">
                                                    {notifications.length === 0 ? (
                                                        <div className="py-8 text-center text-sm text-muted-foreground">
                                                            <Bell className="w-8 h-8 mx-auto mb-2 opacity-20" />
                                                            No notifications yet
                                                        </div>
                                                    ) : (
                                                        notifications.map((n) => (
                                                            <div
                                                                key={n.id}
                                                                className={cn(
                                                                    "px-4 py-3 border-b last:border-b-0 text-sm hover:bg-accent/50 transition-colors",
                                                                    !n.readAt && "bg-primary/5"
                                                                )}
                                                            >
                                                                <p className="font-medium text-xs">{n.title}</p>
                                                                <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.body}</p>
                                                                <p className="text-[10px] text-muted-foreground mt-1">
                                                                    {new Date(n.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                                                                </p>
                                                            </div>
                                                        ))
                                                    )}
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}

                            {/* Auth: User Menu or Sign In */}
                            {isLoading ? (
                                <div className="w-9 h-9 rounded-full bg-muted animate-pulse" />
                            ) : isAuthenticated && user ? (
                                <div className="relative">
                                    <button
                                        onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                                        className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-accent transition-colors"
                                    >
                                        {user.image ? (
                                            <img
                                                src={user.image}
                                                alt={user.name || "User"}
                                                className="w-8 h-8 rounded-full object-cover border-2 border-primary/20"
                                            />
                                        ) : (
                                            <div className="w-8 h-8 rounded-full bg-gradient-primary flex items-center justify-center text-white text-sm font-bold">
                                                {(user.name || user.email)?.[0]?.toUpperCase() || "U"}
                                            </div>
                                        )}
                                        <ChevronDown className={cn(
                                            "w-3.5 h-3.5 text-muted-foreground transition-transform duration-200",
                                            isUserMenuOpen && "rotate-180"
                                        )} />
                                    </button>

                                    {isUserMenuOpen && (
                                        <>
                                            <div
                                                className="fixed inset-0 z-10"
                                                onClick={() => setIsUserMenuOpen(false)}
                                            />
                                            <div className="absolute top-full right-0 mt-2 w-56 rounded-xl border bg-popover shadow-xl z-20 overflow-hidden animate-fade-in">
                                                {/* User info */}
                                                <div className="px-4 py-3 border-b">
                                                    <p className="text-sm font-semibold truncate">{user.name || "User"}</p>
                                                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                                                </div>
                                                <div className="p-1.5">
                                                    <Link
                                                        href="/dashboard"
                                                        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm hover:bg-accent transition-colors"
                                                        onClick={() => setIsUserMenuOpen(false)}
                                                    >
                                                        <LayoutDashboard className="w-4 h-4 text-muted-foreground" />
                                                        Dashboard
                                                    </Link>
                                                    <Link
                                                        href="/dashboard/listings"
                                                        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm hover:bg-accent transition-colors"
                                                        onClick={() => setIsUserMenuOpen(false)}
                                                    >
                                                        <Package className="w-4 h-4 text-muted-foreground" />
                                                        My Listings
                                                    </Link>
                                                    <Link
                                                        href="/dashboard/profile"
                                                        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm hover:bg-accent transition-colors"
                                                        onClick={() => setIsUserMenuOpen(false)}
                                                    >
                                                        <Settings className="w-4 h-4 text-muted-foreground" />
                                                        Settings
                                                    </Link>
                                                    <div className="my-1 border-t" />
                                                    <button
                                                        onClick={() => { setIsUserMenuOpen(false); logout(); }}
                                                        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors w-full text-left"
                                                    >
                                                        <LogOut className="w-4 h-4" />
                                                        Sign Out
                                                    </button>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>
                            ) : (
                                <Link
                                    href="/login"
                                    className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium border rounded-xl hover:bg-accent transition-colors"
                                >
                                    <User className="w-4 h-4" />
                                    Sign In
                                </Link>
                            )}
                        </nav>

                        {/* Mobile toggle */}
                        <div className="flex items-center gap-2 md:hidden">
                            <Link
                                href="/sell"
                                className="p-2 rounded-lg bg-gradient-primary text-white shadow-md shadow-primary/20"
                            >
                                <Plus className="w-5 h-5" />
                            </Link>
                            <button
                                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                                className="p-2 rounded-lg hover:bg-accent transition-colors"
                            >
                                {isMobileMenuOpen ? (
                                    <X className="w-5 h-5" />
                                ) : (
                                    <Menu className="w-5 h-5" />
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Mobile Search */}
                <div className="md:hidden px-4 pb-3">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Search for anything..."
                            className="w-full h-10 pl-10 pr-4 rounded-xl border bg-background/80 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                        />
                    </div>
                </div>
            </header>

            {/* Mobile Menu Overlay */}
            {isMobileMenuOpen && (
                <div className="fixed inset-0 z-40 md:hidden">
                    <div
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                        onClick={() => setIsMobileMenuOpen(false)}
                    />
                    <div className="absolute right-0 top-0 h-full w-80 max-w-[85vw] bg-background shadow-2xl animate-slide-in-right">
                        <div className="flex items-center justify-between p-4 border-b">
                            <span className="text-lg font-bold">Menu</span>
                            <button
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="p-2 rounded-lg hover:bg-accent"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-4 space-y-1">
                            {/* Auth section */}
                            {isAuthenticated && user ? (
                                <>
                                    <div className="flex items-center gap-3 px-4 py-3 mb-2">
                                        {user.image ? (
                                            <img src={user.image} alt="" className="w-10 h-10 rounded-full object-cover border-2 border-primary/20" />
                                        ) : (
                                            <div className="w-10 h-10 rounded-full bg-gradient-primary flex items-center justify-center text-white font-bold">
                                                {(user.name || user.email)?.[0]?.toUpperCase() || "U"}
                                            </div>
                                        )}
                                        <div>
                                            <p className="font-semibold text-sm">{user.name || "User"}</p>
                                            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                                        </div>
                                    </div>
                                    <Link href="/dashboard" className="flex items-center gap-3 px-4 py-2.5 rounded-xl hover:bg-accent transition-colors" onClick={() => setIsMobileMenuOpen(false)}>
                                        <LayoutDashboard className="w-5 h-5 text-primary" />
                                        <span className="font-medium text-sm">Dashboard</span>
                                    </Link>
                                    <Link href="/dashboard/listings" className="flex items-center gap-3 px-4 py-2.5 rounded-xl hover:bg-accent transition-colors" onClick={() => setIsMobileMenuOpen(false)}>
                                        <Package className="w-5 h-5 text-primary" />
                                        <span className="font-medium text-sm">My Listings</span>
                                    </Link>
                                    <Link href="/dashboard/profile" className="flex items-center gap-3 px-4 py-2.5 rounded-xl hover:bg-accent transition-colors" onClick={() => setIsMobileMenuOpen(false)}>
                                        <Settings className="w-5 h-5 text-primary" />
                                        <span className="font-medium text-sm">Settings</span>
                                    </Link>
                                    <button
                                        onClick={() => { setIsMobileMenuOpen(false); logout(); }}
                                        className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors w-full text-left"
                                    >
                                        <LogOut className="w-5 h-5" />
                                        <span className="font-medium text-sm">Sign Out</span>
                                    </button>
                                </>
                            ) : (
                                <Link
                                    href="/login"
                                    className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-accent transition-colors"
                                    onClick={() => setIsMobileMenuOpen(false)}
                                >
                                    <User className="w-5 h-5 text-primary" />
                                    <span className="font-medium">Sign In</span>
                                </Link>
                            )}

                            <div className="pt-4 pb-2">
                                <p className="px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                    Categories
                                </p>
                            </div>
                            {categories.map((cat) => {
                                const Icon = cat.icon;
                                return (
                                    <Link
                                        key={cat.slug}
                                        href={`/browse/${cat.slug}`}
                                        className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm hover:bg-accent transition-colors"
                                        onClick={() => setIsMobileMenuOpen(false)}
                                    >
                                        <Icon className="w-4 h-4 text-primary" />
                                        {cat.name}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

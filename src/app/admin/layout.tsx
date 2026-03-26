"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import {
    LayoutDashboard,
    Users,
    Package,
    ShoppingCart,
    AlertTriangle,
    ChevronRight,
    Shield,
    Loader2,
    Settings,
    MessageSquare,
} from "lucide-react";
import { cn } from "@/lib/utils";

const adminNav = [
    { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { label: "Users", href: "/admin/users", icon: Users },
    { label: "Listings", href: "/admin/listings", icon: Package },
    { label: "Orders", href: "/admin/orders", icon: ShoppingCart },
    { label: "Disputes", href: "/admin/disputes", icon: AlertTriangle },
    { label: "Settings", href: "/admin/settings", icon: Settings },
    { label: "Reviews", href: "/admin/reviews", icon: MessageSquare },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const { user, isAuthenticated, isLoading } = useAuth();
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        if (!isLoading && (!isAuthenticated || user?.role !== "ADMIN")) {
            router.push("/");
        }
    }, [isLoading, isAuthenticated, user, router]);

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!isAuthenticated || user?.role !== "ADMIN") {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <Shield className="w-12 h-12 text-red-400 mx-auto mb-3" />
                    <h1 className="text-lg font-bold mb-1">Access Denied</h1>
                    <p className="text-sm text-muted-foreground">Admin access required.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950/50">
            <div className="flex">
                {/* Sidebar */}
                <aside className="hidden lg:flex flex-col w-56 shrink-0 border-r bg-card min-h-[calc(100vh-64px)] sticky top-16">
                    <div className="px-4 py-5 border-b">
                        <h2 className="text-sm font-bold flex items-center gap-2">
                            <Shield className="w-4 h-4 text-primary" />
                            Admin Panel
                        </h2>
                    </div>
                    <nav className="p-2 space-y-0.5">
                        {adminNav.map((item) => {
                            const Icon = item.icon;
                            const isActive = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href));
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={cn(
                                        "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors",
                                        isActive
                                            ? "bg-primary/10 text-primary font-semibold"
                                            : "text-muted-foreground hover:bg-accent hover:text-foreground"
                                    )}
                                >
                                    <Icon className="w-4 h-4" />
                                    {item.label}
                                </Link>
                            );
                        })}
                    </nav>
                </aside>

                {/* Mobile nav */}
                <div className="lg:hidden w-full border-b bg-card overflow-x-auto">
                    <div className="flex px-2 py-2 gap-1">
                        {adminNav.map((item) => {
                            const Icon = item.icon;
                            const isActive = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href));
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={cn(
                                        "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors",
                                        isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent"
                                    )}
                                >
                                    <Icon className="w-3.5 h-3.5" />
                                    {item.label}
                                </Link>
                            );
                        })}
                    </div>
                </div>

                {/* Main Content */}
                <main className="flex-1 min-w-0">
                    {children}
                </main>
            </div>
        </div>
    );
}

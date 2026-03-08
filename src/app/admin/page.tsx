"use client";

import { useEffect, useState, useCallback } from "react";
import { Loader2, Users, Package, ShoppingCart, IndianRupee, AlertTriangle, TrendingUp, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

function formatPrice(paise: number): string {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);
}

type WidgetName = "users" | "listings" | "orders" | "revenue" | "disputes" | "recentOrders";

interface StatWidgetProps {
    widgetKey: WidgetName;
    label: string;
    icon: React.ElementType;
    color: string;
    renderValue: (data: any) => React.ReactNode;
    renderSub: (data: any) => string;
    data: any;
    onRefresh: (widget: WidgetName) => Promise<void>;
}

function StatWidget({ widgetKey, label, icon: Icon, color, renderValue, renderSub, data, onRefresh }: StatWidgetProps) {
    const [isRefreshing, setIsRefreshing] = useState(false);

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            await onRefresh(widgetKey);
        } finally {
            setIsRefreshing(false);
        }
    };

    return (
        <div className="rounded-2xl border bg-card p-5 group relative">
            <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="absolute top-3 right-3 p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-muted disabled:opacity-50"
                title={`Refresh ${label}`}
            >
                <RefreshCw className={cn("w-3.5 h-3.5 text-muted-foreground", isRefreshing && "animate-spin")} />
            </button>
            <div className="flex items-center gap-3 mb-3">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", color)}>
                    <Icon className="w-5 h-5" />
                </div>
                <span className="text-sm text-muted-foreground">{label}</span>
            </div>
            {data ? (
                <>
                    <p className="text-2xl font-bold">{renderValue(data)}</p>
                    <p className="text-xs text-muted-foreground mt-1">{renderSub(data)}</p>
                </>
            ) : (
                <div className="h-10 flex items-center">
                    <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                </div>
            )}
        </div>
    );
}

export default function AdminDashboard() {
    const [stats, setStats] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        fetch("/api/admin/stats")
            .then((r) => r.json())
            .then(setStats)
            .catch(() => { })
            .finally(() => setIsLoading(false));
    }, []);

    const refreshWidget = useCallback(async (widget: WidgetName) => {
        try {
            const res = await fetch(`/api/admin/stats?widget=${widget}`);
            const data = await res.json();
            setStats((prev: any) => (prev ? { ...prev, ...data } : data));
        } catch {
            // Silently fail — widget keeps its old data
        }
    }, []);

    if (isLoading) {
        return <div className="flex items-center justify-center h-96"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
    }

    if (!stats) return null;

    const widgets: Omit<StatWidgetProps, "onRefresh">[] = [
        {
            widgetKey: "users",
            label: "Total Users",
            icon: Users,
            color: "text-blue-500 bg-blue-50 dark:bg-blue-900/20",
            data: stats.users,
            renderValue: (d: any) => d.total,
            renderSub: (d: any) => `+${d.new30d} this month`,
        },
        {
            widgetKey: "listings",
            label: "Active Listings",
            icon: Package,
            color: "text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20",
            data: stats.listings,
            renderValue: (d: any) => d.active,
            renderSub: (d: any) => `${d.total} total`,
        },
        {
            widgetKey: "orders",
            label: "Orders (30d)",
            icon: ShoppingCart,
            color: "text-purple-500 bg-purple-50 dark:bg-purple-900/20",
            data: stats.orders,
            renderValue: (d: any) => d.last30d,
            renderSub: (d: any) => `${d.total} lifetime`,
        },
        {
            widgetKey: "revenue",
            label: "Revenue (30d)",
            icon: IndianRupee,
            color: "text-amber-500 bg-amber-50 dark:bg-amber-900/20",
            data: stats.revenue,
            renderValue: (d: any) => formatPrice(d.last30d),
            renderSub: (d: any) => `Commission: ${formatPrice(d.commission30d)}`,
        },
        {
            widgetKey: "disputes",
            label: "Open Disputes",
            icon: AlertTriangle,
            color: stats.disputes?.open > 0 ? "text-red-500 bg-red-50 dark:bg-red-900/20" : "text-gray-500 bg-gray-50 dark:bg-gray-800/20",
            data: stats.disputes,
            renderValue: (d: any) => d.open,
            renderSub: (d: any) => `${d.total} total`,
        },
        {
            widgetKey: "revenue",
            label: "Total Revenue",
            icon: TrendingUp,
            color: "text-cyan-500 bg-cyan-50 dark:bg-cyan-900/20",
            data: stats.revenue,
            renderValue: (d: any) => formatPrice(d.total),
            renderSub: () => "All time GMV",
        },
    ];

    return (
        <div className="p-6 lg:p-8">
            <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                {widgets.map((widget, i) => (
                    <StatWidget key={`${widget.widgetKey}-${i}`} {...widget} onRefresh={refreshWidget} />
                ))}
            </div>

            {/* Recent Orders */}
            {stats.recentOrders?.length > 0 && (
                <div className="rounded-2xl border bg-card p-6 group relative">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="font-semibold">Recent Orders (7 days)</h2>
                        <button
                            onClick={() => refreshWidget("recentOrders")}
                            className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-muted"
                            title="Refresh Recent Orders"
                        >
                            <RefreshCw className="w-3.5 h-3.5 text-muted-foreground" />
                        </button>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-xs text-muted-foreground border-b">
                                    <th className="py-2 pr-4">Date</th>
                                    <th className="py-2 pr-4">Amount</th>
                                    <th className="py-2">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {stats.recentOrders.slice(0, 10).map((o: any, i: number) => (
                                    <tr key={i} className="border-b last:border-0">
                                        <td className="py-2 pr-4">{new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</td>
                                        <td className="py-2 pr-4 font-medium">{formatPrice(o.totalAmount)}</td>
                                        <td className="py-2">
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-muted">{o.status.replace(/_/g, " ")}</span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}

"use client";

import { useEffect, useState, useCallback } from "react";
import {
    Loader2,
    Save,
    RefreshCw,
    DollarSign,
    Truck,
    Clock,
    ImageIcon,
    Tag,
    Gauge,
    CheckCircle2,
    AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ConfigItem {
    key: string;
    value: any;
    label: string;
    type: string;
}

type GroupedConfig = Record<string, ConfigItem[]>;

const GROUP_META: Record<string, { label: string; icon: any; description: string }> = {
    commission: {
        label: "Commission & Fees",
        icon: DollarSign,
        description: "Platform commission rates, GST, and refund defaults",
    },
    shipping: {
        label: "Shipping / Package",
        icon: Truck,
        description: "Default and maximum package dimensions for shipments",
    },
    escrow: {
        label: "Escrow & Timers",
        icon: Clock,
        description: "Auto-release windows and deduplication timers",
    },
    listing: {
        label: "Listing Rules",
        icon: Tag,
        description: "Price bounds and text length limits for listings",
    },
    image: {
        label: "Image Upload",
        icon: ImageIcon,
        description: "File size, count, and dimension constraints",
    },
    rate_limit: {
        label: "Rate Limiting",
        icon: Gauge,
        description: "Request throttling per endpoint type. Changes take effect on server restart.",
    },
};

const GROUP_ORDER = ["commission", "shipping", "escrow", "listing", "image", "rate_limit"];

export default function AdminSettingsPage() {
    const [config, setConfig] = useState<GroupedConfig | null>(null);
    const [editedValues, setEditedValues] = useState<Record<string, any>>({});
    const [savingGroup, setSavingGroup] = useState<string | null>(null);
    const [savedGroup, setSavedGroup] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSeeding, setIsSeeding] = useState(false);

    const fetchConfig = useCallback(async () => {
        try {
            const res = await fetch("/api/admin/config");
            if (res.ok) {
                const data = await res.json();
                setConfig(data);
                setEditedValues({});
            }
        } catch {
            // Silently fail
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchConfig();
    }, [fetchConfig]);

    const handleChange = (key: string, value: any, type: string) => {
        let parsed = value;
        if (type === "number") {
            parsed = value === "" ? "" : Number(value);
        } else if (type === "boolean") {
            parsed = value === "true" || value === true;
        }
        setEditedValues((prev) => ({ ...prev, [key]: parsed }));
    };

    const getGroupEdits = (group: string): Array<{ key: string; value: any }> => {
        const items = config?.[group] || [];
        return items
            .filter((item) => editedValues[item.key] !== undefined && editedValues[item.key] !== item.value)
            .map((item) => ({ key: item.key, value: editedValues[item.key] }));
    };

    const saveGroup = async (group: string) => {
        const edits = getGroupEdits(group);
        if (edits.length === 0) return;

        setSavingGroup(group);
        setErrorMsg(null);
        try {
            const res = await fetch("/api/admin/config", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ updates: edits }),
            });

            if (res.ok) {
                setSavedGroup(group);
                setTimeout(() => setSavedGroup(null), 2000);
                await fetchConfig();
            } else {
                const data = await res.json();
                setErrorMsg(data.error || "Save failed");
            }
        } catch {
            setErrorMsg("Network error");
        } finally {
            setSavingGroup(null);
        }
    };

    const seedDefaults = async () => {
        setIsSeeding(true);
        try {
            await fetch("/api/admin/config", { method: "POST" });
            await fetchConfig();
        } finally {
            setIsSeeding(false);
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-96">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    const isEmpty = !config || Object.keys(config).length === 0;

    return (
        <div className="p-6 lg:p-8 max-w-4xl">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-bold">Settings</h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        Configure platform constants. Changes apply immediately (except rate limits).
                    </p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={seedDefaults}
                        disabled={isSeeding}
                        className="px-3 py-2 text-xs font-medium border rounded-lg hover:bg-accent transition-colors disabled:opacity-50 flex items-center gap-1.5"
                    >
                        {isSeeding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                        Seed Defaults
                    </button>
                </div>
            </div>

            {errorMsg && (
                <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {errorMsg}
                </div>
            )}

            {isEmpty ? (
                <div className="text-center py-16 border rounded-2xl bg-card">
                    <p className="text-muted-foreground mb-4">No config values found in database.</p>
                    <button
                        onClick={seedDefaults}
                        disabled={isSeeding}
                        className="px-5 py-2.5 bg-gradient-primary text-white font-semibold rounded-xl shadow-md hover:shadow-lg transition-all disabled:opacity-50"
                    >
                        {isSeeding ? "Seeding..." : "Seed Default Values"}
                    </button>
                </div>
            ) : (
                <div className="space-y-6">
                    {GROUP_ORDER.filter((g) => config![g]).map((groupKey) => {
                        const meta = GROUP_META[groupKey];
                        const items = config![groupKey];
                        const Icon = meta?.icon;
                        const edits = getGroupEdits(groupKey);
                        const hasChanges = edits.length > 0;

                        return (
                            <div key={groupKey} className="rounded-2xl border bg-card overflow-hidden">
                                <div className="px-5 py-4 border-b bg-muted/30 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        {Icon && <Icon className="w-5 h-5 text-primary" />}
                                        <div>
                                            <h2 className="font-semibold text-sm">{meta?.label || groupKey}</h2>
                                            <p className="text-xs text-muted-foreground">{meta?.description}</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => saveGroup(groupKey)}
                                        disabled={!hasChanges || savingGroup === groupKey}
                                        className={cn(
                                            "px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all",
                                            hasChanges
                                                ? "bg-primary text-white shadow-sm hover:shadow-md"
                                                : savedGroup === groupKey
                                                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                                                    : "bg-muted text-muted-foreground cursor-not-allowed"
                                        )}
                                    >
                                        {savingGroup === groupKey ? (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : savedGroup === groupKey ? (
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                        ) : (
                                            <Save className="w-3.5 h-3.5" />
                                        )}
                                        {savedGroup === groupKey ? "Saved" : "Save"}
                                    </button>
                                </div>

                                <div className="divide-y">
                                    {items.map((item) => {
                                        const currentValue = editedValues[item.key] !== undefined
                                            ? editedValues[item.key]
                                            : item.value;
                                        const isEdited = editedValues[item.key] !== undefined && editedValues[item.key] !== item.value;

                                        return (
                                            <div
                                                key={item.key}
                                                className={cn(
                                                    "px-5 py-3 flex items-center justify-between gap-4",
                                                    isEdited && "bg-amber-50/50 dark:bg-amber-950/10"
                                                )}
                                            >
                                                <div className="min-w-0">
                                                    <p className="text-sm font-medium">{item.label}</p>
                                                    <p className="text-[10px] text-muted-foreground font-mono">{item.key}</p>
                                                </div>
                                                <div className="shrink-0">
                                                    {item.type === "boolean" ? (
                                                        <select
                                                            value={String(currentValue)}
                                                            onChange={(e) => handleChange(item.key, e.target.value, item.type)}
                                                            className="h-9 px-3 rounded-lg border bg-background text-sm min-w-[100px]"
                                                        >
                                                            <option value="true">Enabled</option>
                                                            <option value="false">Disabled</option>
                                                        </select>
                                                    ) : item.type === "string" ? (
                                                        <input
                                                            type="text"
                                                            value={currentValue}
                                                            onChange={(e) => handleChange(item.key, e.target.value, item.type)}
                                                            className="h-9 px-3 rounded-lg border bg-background text-sm w-40 text-right"
                                                        />
                                                    ) : (
                                                        <input
                                                            type="number"
                                                            value={currentValue}
                                                            onChange={(e) => handleChange(item.key, e.target.value, item.type)}
                                                            step={groupKey === "commission" ? 0.01 : 1}
                                                            className="h-9 px-3 rounded-lg border bg-background text-sm w-32 text-right font-mono"
                                                        />
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

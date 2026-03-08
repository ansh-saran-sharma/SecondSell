import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind CSS classes with clsx
 */
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

/**
 * Format paise to INR display string
 * @param paise - Amount in paise (1 INR = 100 paise)
 * @returns Formatted string like "₹1,234.56"
 */
export function formatPrice(paise: number): string {
    const rupees = paise / 100;
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(rupees);
}

/**
 * Format paise to compact INR (e.g., "₹1.2K", "₹15L")
 */
export function formatPriceCompact(paise: number): string {
    const rupees = paise / 100;
    if (rupees >= 10000000) return `₹${(rupees / 10000000).toFixed(1)}Cr`;
    if (rupees >= 100000) return `₹${(rupees / 100000).toFixed(1)}L`;
    if (rupees >= 1000) return `₹${(rupees / 1000).toFixed(1)}K`;
    return formatPrice(paise);
}

/**
 * Convert rupees to paise (for form inputs)
 */
export function rupeesToPaise(rupees: number): number {
    return Math.round(rupees * 100);
}

/**
 * Convert paise to rupees (for display)
 */
export function paiseToRupees(paise: number): number {
    return paise / 100;
}

/**
 * Format a date to IST display string
 */
export function formatDate(date: Date | string, options?: Intl.DateTimeFormatOptions): string {
    const d = typeof date === "string" ? new Date(date) : date;
    return d.toLocaleDateString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
        year: "numeric",
        ...options,
    });
}

/**
 * Format relative time (e.g., "2 hours ago", "3 days ago")
 */
export function formatRelativeTime(date: Date | string): string {
    const d = typeof date === "string" ? new Date(date) : date;
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHr = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHr / 24);

    if (diffSec < 60) return "just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
    return formatDate(d);
}

/**
 * Generate a slug from a string
 */
export function slugify(text: string): string {
    return text
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .substring(0, 100);
}

/**
 * Truncate text to a maximum length
 */
export function truncate(text: string, maxLength: number): string {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + "...";
}

/**
 * Get initials from a name (for avatar fallback)
 */
export function getInitials(name: string): string {
    return name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .substring(0, 2);
}

/**
 * Condition display labels
 */
export const conditionLabels: Record<string, { label: string; color: string }> = {
    LIKE_NEW: { label: "Like New", color: "text-emerald-600 bg-emerald-50" },
    GOOD: { label: "Good", color: "text-blue-600 bg-blue-50" },
    FAIR: { label: "Fair", color: "text-amber-600 bg-amber-50" },
    POOR: { label: "Poor", color: "text-red-600 bg-red-50" },
};

/**
 * Listing status display labels
 */
export const statusLabels: Record<string, { label: string; color: string }> = {
    DRAFT: { label: "Draft", color: "text-gray-600 bg-gray-100" },
    ACTIVE: { label: "Active", color: "text-emerald-600 bg-emerald-50" },
    SOLD: { label: "Sold", color: "text-blue-600 bg-blue-50" },
    REMOVED: { label: "Removed", color: "text-red-600 bg-red-50" },
    FLAGGED: { label: "Flagged", color: "text-orange-600 bg-orange-50" },
};

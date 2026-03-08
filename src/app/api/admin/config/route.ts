import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getGroupedConfig, setConfigBatch, seedConfigDefaults, CONFIG_DEFAULTS } from "@/lib/config";

// GET /api/admin/config — Get all config grouped by category
export async function GET() {
    try {
        const session = await auth();
        if (!session?.user?.id || session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Admin access required" }, { status: 403 });
        }

        const grouped = await getGroupedConfig();
        return NextResponse.json(grouped);
    } catch (error) {
        console.error("Admin config GET error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

// PATCH /api/admin/config — Update config values
// Body: { updates: [{ key: string, value: any }] }
export async function PATCH(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id || session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Admin access required" }, { status: 403 });
        }

        const { updates } = await req.json();

        if (!Array.isArray(updates) || updates.length === 0) {
            return NextResponse.json({ error: "updates array is required" }, { status: 400 });
        }

        // Validate all keys exist and types match
        for (const { key, value } of updates) {
            const def = CONFIG_DEFAULTS[key];
            if (!def) {
                return NextResponse.json({ error: `Unknown config key: ${key}` }, { status: 400 });
            }
            if (def.type === "number" && typeof value !== "number") {
                return NextResponse.json({ error: `${key} must be a number` }, { status: 400 });
            }
            if (def.type === "boolean" && typeof value !== "boolean") {
                return NextResponse.json({ error: `${key} must be a boolean` }, { status: 400 });
            }
            if (def.type === "string" && typeof value !== "string") {
                return NextResponse.json({ error: `${key} must be a string` }, { status: 400 });
            }
        }

        await setConfigBatch(updates);

        return NextResponse.json({ success: true, updated: updates.length });
    } catch (error) {
        console.error("Admin config PATCH error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

// POST /api/admin/config — Seed defaults (idempotent)
export async function POST() {
    try {
        const session = await auth();
        if (!session?.user?.id || session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Admin access required" }, { status: 403 });
        }

        const count = await seedConfigDefaults();
        return NextResponse.json({ success: true, seeded: count });
    } catch (error) {
        console.error("Admin config seed error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

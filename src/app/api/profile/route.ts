import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { editProfileSchema } from "@/validators/user.schema";
import { checkRateLimit, writeLimiter } from "@/lib/rate-limit";

export async function GET() {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const profile = await prisma.userProfile.findUnique({
            where: { userId: session.user.id },
        });

        if (!profile) {
            return NextResponse.json({
                displayName: "",
                bio: "",
                avatarUrl: null,
                city: "",
                state: "",
                pincode: "",
            });
        }

        return NextResponse.json({
            displayName: profile.displayName || "",
            bio: profile.bio || "",
            avatarUrl: profile.avatarUrl,
            city: profile.city || "",
            state: profile.state || "",
            pincode: profile.pincode || "",
        });
    } catch (error) {
        console.error("Get profile error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function PATCH(req: Request) {
    try {
        // Rate limit write operations
        const rateLimited = await checkRateLimit(req, writeLimiter);
        if (rateLimited) return rateLimited;

        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const parsed = editProfileSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json(
                { error: "Validation failed", details: parsed.error.flatten() },
                { status: 400 }
            );
        }

        // Filter out undefined values
        const data: Record<string, string | null> = {};
        for (const [key, value] of Object.entries(parsed.data)) {
            if (value !== undefined) {
                data[key] = value || null;
            }
        }

        await prisma.userProfile.update({
            where: { userId: session.user.id },
            data,
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Update profile error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { completeProfileSchema } from "@/validators/user.schema";
import { checkRateLimit, writeLimiter } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
    try {
        // Rate limit write operations
        const rateLimited = await checkRateLimit(req, writeLimiter);
        if (rateLimited) return rateLimited;

        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const parsed = completeProfileSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json(
                { error: "Validation failed", details: parsed.error.flatten() },
                { status: 400 }
            );
        }

        const { displayName, phone, city, state, pincode, bio } = parsed.data;

        // Check if phone is already taken by another user
        const existingPhone = await prisma.user.findFirst({
            where: {
                phone,
                id: { not: session.user.id },
            },
        });

        if (existingPhone) {
            return NextResponse.json(
                { error: "This phone number is already registered to another account" },
                { status: 409 }
            );
        }

        // Update phone on user
        await prisma.user.update({
            where: { id: session.user.id },
            data: { phone },
        });

        // Upsert profile
        await prisma.userProfile.upsert({
            where: { userId: session.user.id },
            update: {
                displayName,
                city,
                state,
                pincode,
                bio: bio || null,
            },
            create: {
                userId: session.user.id,
                displayName,
                city,
                state,
                pincode,
                bio: bio || null,
            },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Profile completion error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}

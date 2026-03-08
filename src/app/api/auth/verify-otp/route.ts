import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { phoneOtpSchema } from "@/validators/user.schema";
import { verifyOtp } from "@/lib/otp-store";

// POST /api/auth/verify-otp — Verify phone OTP
export async function POST(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const parsed = phoneOtpSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json(
                { error: "Invalid input" },
                { status: 400 }
            );
        }

        const { phone, otp } = parsed.data;

        // In dev mode, accept "123456"
        if (process.env.NODE_ENV !== "production") {
            if (otp !== "123456") {
                return NextResponse.json(
                    { error: "Invalid OTP. Use 123456 in development mode." },
                    { status: 400 }
                );
            }
        } else {
            // Verify against shared OTP store
            const result = verifyOtp(phone, otp);

            if (result === "expired") {
                return NextResponse.json(
                    { error: "OTP expired. Please request a new one." },
                    { status: 400 }
                );
            }

            if (result === false) {
                return NextResponse.json(
                    { error: "Invalid OTP. Please try again." },
                    { status: 400 }
                );
            }
        }

        // Mark phone as verified
        await prisma.user.update({
            where: { id: session.user.id },
            data: {
                phone,
                phoneVerified: true,
            },
        });

        return NextResponse.json({ success: true, message: "Phone verified successfully" });
    } catch (error) {
        console.error("Verify OTP error:", error);
        return NextResponse.json(
            { error: "Verification failed" },
            { status: 500 }
        );
    }
}

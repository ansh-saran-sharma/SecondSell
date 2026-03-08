import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { sendOtpSchema } from "@/validators/user.schema";
import { checkRateLimit, authLimiter } from "@/lib/rate-limit";
import { storeOtp, isRecentlySent } from "@/lib/otp-store";

// POST /api/auth/send-otp — Generate & send OTP to phone
export async function POST(req: NextRequest) {
    try {
        // Rate limit: 5 OTP requests per minute per IP
        const rateLimited = checkRateLimit(req, authLimiter);
        if (rateLimited) return rateLimited;

        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const parsed = sendOtpSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json(
                { error: "Invalid phone number" },
                { status: 400 }
            );
        }

        const { phone } = parsed.data;

        // Cooldown: max 1 OTP per 30 seconds
        if (isRecentlySent(phone)) {
            return NextResponse.json(
                { error: "Please wait before requesting another OTP" },
                { status: 429 }
            );
        }

        // Generate OTP (mock: always "123456" in dev)
        const otp = process.env.NODE_ENV === "production"
            ? Math.floor(100000 + Math.random() * 900000).toString()
            : "123456";

        // Store OTP with 5-minute expiry
        storeOtp(phone, otp);

        // In production: Send via MSG91
        // const msg91Response = await fetch('https://control.msg91.com/api/v5/otp', {
        //   method: 'POST',
        //   headers: {
        //     'Content-Type': 'application/json',
        //     'authkey': process.env.MSG91_AUTH_KEY!,
        //   },
        //   body: JSON.stringify({
        //     template_id: process.env.MSG91_TEMPLATE_ID,
        //     mobile: `91${phone}`,
        //     otp,
        //   }),
        // });

        console.log(`[DEV] OTP for +91${phone}: ${otp}`);

        return NextResponse.json({ success: true, message: "OTP sent successfully" });
    } catch (error) {
        console.error("Send OTP error:", error);
        return NextResponse.json(
            { error: "Failed to send OTP" },
            { status: 500 }
        );
    }
}

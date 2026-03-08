"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { Phone, Loader2, CheckCircle2, ArrowLeft, RefreshCw } from "lucide-react";

export default function VerifyPhonePage() {
    const { user, isAuthenticated, isLoading: authLoading, refreshSession } = useAuth();
    const router = useRouter();
    const [step, setStep] = useState<"send" | "verify" | "success">("send");
    const [phone, setPhone] = useState("");
    const [otp, setOtp] = useState(["", "", "", "", "", ""]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [canResend, setCanResend] = useState(false);
    const [countdown, setCountdown] = useState(0);
    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

    // Redirect if not logged in
    useEffect(() => {
        if (!authLoading && !isAuthenticated) {
            router.push("/login");
        }
    }, [authLoading, isAuthenticated, router]);

    // Set phone from user data
    useEffect(() => {
        if (user?.phoneVerified) {
            router.push("/dashboard");
        }
    }, [user, router]);

    // Countdown timer for resend
    useEffect(() => {
        if (countdown > 0) {
            const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
            return () => clearTimeout(timer);
        } else if (countdown === 0 && step === "verify") {
            setCanResend(true);
        }
    }, [countdown, step]);

    const handleSendOtp = async () => {
        if (!phone || !/^[6-9]\d{9}$/.test(phone)) {
            setError("Enter a valid 10-digit Indian mobile number");
            return;
        }
        setError("");
        setIsLoading(true);

        try {
            const res = await fetch("/api/auth/send-otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ phone }),
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || "Failed to send OTP");
            }

            setStep("verify");
            setCountdown(30);
            setCanResend(false);
            // Focus first OTP input
            setTimeout(() => inputRefs.current[0]?.focus(), 100);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleOtpChange = (index: number, value: string) => {
        if (!/^\d?$/.test(value)) return;
        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);

        // Auto-focus next input
        if (value && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }
    };

    const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
        if (e.key === "Backspace" && !otp[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const handleOtpPaste = (e: React.ClipboardEvent) => {
        e.preventDefault();
        const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
        const newOtp = [...otp];
        for (let i = 0; i < 6; i++) {
            newOtp[i] = pasted[i] || "";
        }
        setOtp(newOtp);
        if (pasted.length === 6) {
            // Auto-verify
            inputRefs.current[5]?.focus();
        }
    };

    const handleVerifyOtp = async () => {
        const otpString = otp.join("");
        if (otpString.length !== 6) {
            setError("Enter the complete 6-digit OTP");
            return;
        }
        setError("");
        setIsLoading(true);

        try {
            const res = await fetch("/api/auth/verify-otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ phone, otp: otpString }),
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || "Invalid OTP");
            }

            setStep("success");
            await refreshSession();
            setTimeout(() => router.push("/dashboard"), 2000);
        } catch (err: any) {
            setError(err.message);
            setOtp(["", "", "", "", "", ""]);
            inputRefs.current[0]?.focus();
        } finally {
            setIsLoading(false);
        }
    };

    const handleResend = () => {
        setOtp(["", "", "", "", "", ""]);
        setError("");
        handleSendOtp();
    };

    if (authLoading) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
            <div className="fixed inset-0 -z-10 overflow-hidden">
                <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-200/20 rounded-full blur-3xl" />
                <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-purple-200/20 rounded-full blur-3xl" />
            </div>

            <div className="w-full max-w-md animate-fade-in">
                <div className="rounded-3xl border bg-card/80 backdrop-blur-xl shadow-2xl shadow-primary/5 p-8 sm:p-10">
                    {step === "success" ? (
                        <div className="text-center">
                            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mx-auto mb-4">
                                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                            </div>
                            <h1 className="text-2xl font-bold mb-2">Phone Verified!</h1>
                            <p className="text-sm text-muted-foreground">
                                Your phone number has been verified successfully. Redirecting...
                            </p>
                        </div>
                    ) : step === "verify" ? (
                        <>
                            <button
                                onClick={() => { setStep("send"); setOtp(["", "", "", "", "", ""]); setError(""); }}
                                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
                            >
                                <ArrowLeft className="w-4 h-4" />
                                Change number
                            </button>

                            <div className="text-center mb-8">
                                <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                                    <Phone className="w-7 h-7 text-primary" />
                                </div>
                                <h1 className="text-2xl font-bold mb-2">Enter OTP</h1>
                                <p className="text-sm text-muted-foreground">
                                    We sent a 6-digit code to <span className="font-medium text-foreground">+91 {phone}</span>
                                </p>
                            </div>

                            {/* OTP Inputs */}
                            <div className="flex justify-center gap-2.5 mb-6" onPaste={handleOtpPaste}>
                                {otp.map((digit, i) => (
                                    <input
                                        key={i}
                                        ref={(el) => { inputRefs.current[i] = el; }}
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={1}
                                        value={digit}
                                        onChange={(e) => handleOtpChange(i, e.target.value)}
                                        onKeyDown={(e) => handleOtpKeyDown(i, e)}
                                        className="w-12 h-14 text-center text-xl font-bold rounded-xl border-2 bg-background focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                    />
                                ))}
                            </div>

                            {error && (
                                <p className="text-sm text-red-500 text-center mb-4">{error}</p>
                            )}

                            <button
                                onClick={handleVerifyOtp}
                                disabled={isLoading || otp.join("").length !== 6}
                                className="w-full h-12 bg-gradient-primary text-white font-semibold rounded-xl shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-300 hover:-translate-y-0.5 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                            >
                                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Verify OTP"}
                            </button>

                            <div className="text-center mt-4">
                                {canResend ? (
                                    <button
                                        onClick={handleResend}
                                        className="text-sm text-primary font-medium hover:underline flex items-center gap-1 mx-auto"
                                    >
                                        <RefreshCw className="w-3.5 h-3.5" />
                                        Resend OTP
                                    </button>
                                ) : (
                                    <p className="text-xs text-muted-foreground">
                                        Resend in {countdown}s
                                    </p>
                                )}
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="text-center mb-8">
                                <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                                    <Phone className="w-7 h-7 text-primary" />
                                </div>
                                <h1 className="text-2xl font-bold mb-2">Verify Your Phone</h1>
                                <p className="text-sm text-muted-foreground">
                                    A verified phone number builds trust with buyers and sellers
                                </p>
                            </div>

                            <div>
                                <label className="text-sm font-medium mb-1.5 block">Mobile Number</label>
                                <div className="relative mb-4">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-medium">+91</span>
                                    <input
                                        type="tel"
                                        value={phone}
                                        onChange={(e) => { setPhone(e.target.value.replace(/\D/g, "").slice(0, 10)); setError(""); }}
                                        placeholder="9876543210"
                                        maxLength={10}
                                        className="w-full h-12 pl-12 pr-4 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                    />
                                </div>

                                {error && (
                                    <p className="text-sm text-red-500 mb-4">{error}</p>
                                )}

                                <button
                                    onClick={handleSendOtp}
                                    disabled={isLoading || phone.length !== 10}
                                    className="w-full h-12 bg-gradient-primary text-white font-semibold rounded-xl shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-300 hover:-translate-y-0.5 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                                >
                                    {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Send OTP"}
                                </button>
                            </div>

                            <p className="text-xs text-muted-foreground text-center mt-4">
                                Standard SMS charges may apply
                            </p>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

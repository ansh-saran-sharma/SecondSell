"use client";

import { useState } from "react";
import { Metadata } from "next";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { Mail, Apple, Facebook, Loader2, Check, ArrowRight } from "lucide-react";

export default function LoginPage() {
    const { login } = useAuth();
    const [email, setEmail] = useState("");
    const [isLoadingProvider, setIsLoadingProvider] = useState<string | null>(null);
    const [magicLinkSent, setMagicLinkSent] = useState(false);

    const handleOAuth = async (provider: "google" | "apple" | "facebook") => {
        setIsLoadingProvider(provider);
        try {
            await login(provider);
        } catch {
            setIsLoadingProvider(null);
        }
    };

    const handleMagicLink = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email) return;
        setIsLoadingProvider("resend");
        try {
            await login("resend", { email });
            setMagicLinkSent(true);
        } catch {
            setIsLoadingProvider(null);
        }
    };

    if (magicLinkSent) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
                <div className="w-full max-w-md animate-fade-in">
                    <div className="rounded-3xl border bg-card/80 backdrop-blur-xl shadow-2xl shadow-primary/5 p-8 sm:p-10 text-center">
                        <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mx-auto mb-4">
                            <Check className="w-8 h-8 text-emerald-600" />
                        </div>
                        <h1 className="text-2xl font-bold mb-2">Check Your Email</h1>
                        <p className="text-sm text-muted-foreground mb-2">
                            We sent a magic link to
                        </p>
                        <p className="text-sm font-semibold mb-6">{email}</p>
                        <p className="text-xs text-muted-foreground">
                            Click the link in the email to sign in. It expires in 10 minutes.
                        </p>
                        <button
                            onClick={() => { setMagicLinkSent(false); setIsLoadingProvider(null); }}
                            className="mt-6 text-sm text-primary font-medium hover:underline flex items-center justify-center gap-1 mx-auto"
                        >
                            <ArrowRight className="w-3.5 h-3.5 rotate-180" />
                            Use a different email
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
            {/* Background decoration */}
            <div className="fixed inset-0 -z-10 overflow-hidden">
                <div className="absolute -top-40 -right-40 w-96 h-96 bg-orange-200/20 rounded-full blur-3xl" />
                <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-amber-200/20 rounded-full blur-3xl" />
            </div>

            <div className="w-full max-w-md animate-fade-in">
                {/* Glass Card */}
                <div className="rounded-3xl border bg-card/80 backdrop-blur-xl shadow-2xl shadow-primary/5 p-8 sm:p-10">
                    {/* Header */}
                    <div className="text-center mb-8">
                        <h1 className="text-2xl font-bold mb-2">Welcome to SecondSell</h1>
                        <p className="text-sm text-muted-foreground">
                            Sign in to buy, sell, and manage your listings
                        </p>
                    </div>

                    {/* Social Login Buttons */}
                    <div className="space-y-3 mb-6">
                        <button
                            onClick={() => handleOAuth("google")}
                            disabled={!!isLoadingProvider}
                            className="w-full flex items-center justify-center gap-3 h-12 rounded-xl border-2 font-medium text-sm hover:bg-accent transition-all duration-200 hover:border-primary/20 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isLoadingProvider === "google" ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <svg className="w-5 h-5" viewBox="0 0 24 24">
                                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                                </svg>
                            )}
                            Continue with Google
                        </button>

                        <button
                            onClick={() => handleOAuth("apple")}
                            disabled={!!isLoadingProvider}
                            className="w-full flex items-center justify-center gap-3 h-12 rounded-xl bg-black text-white font-medium text-sm hover:bg-gray-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isLoadingProvider === "apple" ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <Apple className="w-5 h-5" />
                            )}
                            Continue with Apple
                        </button>

                        <button
                            onClick={() => handleOAuth("facebook")}
                            disabled={!!isLoadingProvider}
                            className="w-full flex items-center justify-center gap-3 h-12 rounded-xl bg-[#1877F2] text-white font-medium text-sm hover:bg-[#166FE5] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isLoadingProvider === "facebook" ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <Facebook className="w-5 h-5" />
                            )}
                            Continue with Facebook
                        </button>
                    </div>

                    {/* Divider */}
                    <div className="flex items-center gap-4 my-6">
                        <div className="flex-1 h-px bg-border" />
                        <span className="text-xs text-muted-foreground font-medium">OR</span>
                        <div className="flex-1 h-px bg-border" />
                    </div>

                    {/* Magic Link */}
                    <form onSubmit={handleMagicLink}>
                        <label className="text-sm font-medium mb-2 block">
                            Email (Magic Link)
                        </label>
                        <div className="relative mb-3">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                required
                                className="w-full h-12 pl-10 pr-4 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={!!isLoadingProvider || !email}
                            className="w-full h-12 bg-gradient-primary text-white font-semibold rounded-xl shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-300 hover:-translate-y-0.5 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                        >
                            {isLoadingProvider === "resend" ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Mail className="w-4 h-4" />
                            )}
                            Send Magic Link
                        </button>
                        <p className="text-xs text-muted-foreground text-center mt-3">
                            We&rsquo;ll email you a secure link to sign in — no password needed.
                        </p>
                    </form>

                    {/* Footer */}
                    <p className="text-xs text-muted-foreground text-center mt-8">
                        By continuing, you agree to our{" "}
                        <Link href="/terms" className="text-primary hover:underline">
                            Terms of Service
                        </Link>{" "}
                        and{" "}
                        <Link href="/privacy" className="text-primary hover:underline">
                            Privacy Policy
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}

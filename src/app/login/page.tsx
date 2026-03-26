"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { Mail, Loader2, Check, ArrowRight } from "lucide-react";

export default function LoginPage() {
    const { login } = useAuth();
    const [email, setEmail] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [magicLinkSent, setMagicLinkSent] = useState(false);

    const handleMagicLink = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email) return;
        setIsLoading(true);
        try {
            await login("resend", { email });
            setMagicLinkSent(true);
        } catch {
            setIsLoading(false);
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
                            onClick={() => { setMagicLinkSent(false); setIsLoading(false); }}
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
                        <div className="w-14 h-14 rounded-2xl bg-gradient-primary flex items-center justify-center mx-auto mb-4 shadow-lg shadow-primary/20">
                            <Mail className="w-7 h-7 text-white" />
                        </div>
                        <h1 className="text-2xl font-bold mb-2">Welcome to SecondSell</h1>
                        <p className="text-sm text-muted-foreground">
                            Sign in with your email — no password needed
                        </p>
                    </div>

                    {/* Magic Link Form */}
                    <form onSubmit={handleMagicLink} className="space-y-4">
                        <div>
                            <label className="text-sm font-medium mb-2 block">
                                Email address
                            </label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@example.com"
                                    required
                                    autoFocus
                                    className="w-full h-12 pl-10 pr-4 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading || !email}
                            className="w-full h-12 bg-gradient-primary text-white font-semibold rounded-xl shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-300 hover:-translate-y-0.5 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                        >
                            {isLoading ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Mail className="w-4 h-4" />
                            )}
                            {isLoading ? "Sending link…" : "Send Magic Link"}
                        </button>

                        <p className="text-xs text-muted-foreground text-center">
                            We&rsquo;ll email you a secure sign-in link — no password needed.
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

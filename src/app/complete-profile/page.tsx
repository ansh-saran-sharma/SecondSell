"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { completeProfileSchema, type CompleteProfileInput } from "@/validators/user.schema";
import {
    User,
    Phone,
    MapPin,
    FileText,
    Loader2,
    CheckCircle2,
    ArrowRight,
    Camera,
} from "lucide-react";
import { INDIAN_STATES } from "@/lib/constants";

export default function CompleteProfilePage() {
    const { user, isAuthenticated, isLoading: authLoading, refreshSession } = useAuth();
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState(false);

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<CompleteProfileInput>({
        resolver: zodResolver(completeProfileSchema),
        defaultValues: {
            displayName: user?.name || "",
            phone: "",
            city: "",
            state: "",
            pincode: "",
            bio: "",
        },
    });

    // Redirect if not logged in
    useEffect(() => {
        if (!authLoading && !isAuthenticated) {
            router.push("/login");
        }
    }, [authLoading, isAuthenticated, router]);

    // Redirect if profile already complete
    useEffect(() => {
        if (isAuthenticated && user?.profileComplete) {
            router.push("/dashboard");
        }
    }, [isAuthenticated, user, router]);

    const onSubmit = async (data: CompleteProfileInput) => {
        setIsSubmitting(true);
        try {
            const res = await fetch("/api/profile/complete", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            });

            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.error || "Failed to update profile");
            }

            setSubmitSuccess(true);
            await refreshSession();

            // Redirect to dashboard after a brief success animation
            setTimeout(() => {
                router.push("/dashboard");
            }, 1500);
        } catch (error) {
            console.error("Profile update error:", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (authLoading) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (submitSuccess) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center px-4">
                <div className="text-center animate-fade-in">
                    <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mx-auto mb-4">
                        <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                    </div>
                    <h1 className="text-2xl font-bold mb-2">Profile Complete!</h1>
                    <p className="text-sm text-muted-foreground">
                        Redirecting you to the dashboard...
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950/50">
            <div className="max-w-2xl mx-auto px-4 py-10 lg:py-16">
                <div className="animate-fade-in">
                    {/* Header */}
                    <div className="text-center mb-8">
                        <h1 className="text-3xl font-bold mb-2">Complete Your Profile</h1>
                        <p className="text-muted-foreground">
                            Help buyers trust you with a complete profile
                        </p>
                    </div>

                    {/* Form Card */}
                    <div className="rounded-2xl border bg-card shadow-lg p-6 sm:p-8">
                        {/* Avatar */}
                        <div className="flex flex-col items-center mb-8">
                            <div className="relative group">
                                {user?.image ? (
                                    <img
                                        src={user.image}
                                        alt=""
                                        className="w-24 h-24 rounded-full object-cover border-4 border-primary/20"
                                    />
                                ) : (
                                    <div className="w-24 h-24 rounded-full bg-gradient-primary flex items-center justify-center text-white text-3xl font-bold">
                                        {(user?.name || user?.email)?.[0]?.toUpperCase() || "U"}
                                    </div>
                                )}
                                <button
                                    type="button"
                                    className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center shadow-lg hover:bg-primary/90 transition-colors"
                                >
                                    <Camera className="w-4 h-4" />
                                </button>
                            </div>
                            <p className="text-sm text-muted-foreground mt-2">{user?.email}</p>
                        </div>

                        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                            {/* Display Name */}
                            <div>
                                <label className="text-sm font-medium mb-1.5 block">
                                    Display Name <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                    <input
                                        {...register("displayName")}
                                        placeholder="e.g. Arjun Mehta"
                                        className="w-full h-11 pl-10 pr-4 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                    />
                                </div>
                                {errors.displayName && (
                                    <p className="text-xs text-red-500 mt-1">{errors.displayName.message}</p>
                                )}
                            </div>

                            {/* Phone */}
                            <div>
                                <label className="text-sm font-medium mb-1.5 block">
                                    Mobile Number <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                    <span className="absolute left-10 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">+91</span>
                                    <input
                                        {...register("phone")}
                                        type="tel"
                                        placeholder="9876543210"
                                        maxLength={10}
                                        className="w-full h-11 pl-[4.5rem] pr-4 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                    />
                                </div>
                                {errors.phone && (
                                    <p className="text-xs text-red-500 mt-1">{errors.phone.message}</p>
                                )}
                                <p className="text-xs text-muted-foreground mt-1">
                                    You&rsquo;ll verify via OTP after saving
                                </p>
                            </div>

                            {/* City + State */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm font-medium mb-1.5 block">
                                        City <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                        <input
                                            {...register("city")}
                                            placeholder="e.g. Bangalore"
                                            className="w-full h-11 pl-10 pr-4 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                        />
                                    </div>
                                    {errors.city && (
                                        <p className="text-xs text-red-500 mt-1">{errors.city.message}</p>
                                    )}
                                </div>
                                <div>
                                    <label className="text-sm font-medium mb-1.5 block">
                                        State <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        {...register("state")}
                                        className="w-full h-11 px-4 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 appearance-none cursor-pointer"
                                    >
                                        <option value="">Select state</option>
                                        {INDIAN_STATES.map((s) => (
                                            <option key={s} value={s}>{s}</option>
                                        ))}
                                    </select>
                                    {errors.state && (
                                        <p className="text-xs text-red-500 mt-1">{errors.state.message}</p>
                                    )}
                                </div>
                            </div>

                            {/* Pincode */}
                            <div>
                                <label className="text-sm font-medium mb-1.5 block">
                                    Pincode <span className="text-red-500">*</span>
                                </label>
                                <input
                                    {...register("pincode")}
                                    placeholder="560001"
                                    maxLength={6}
                                    className="w-full h-11 px-4 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                />
                                {errors.pincode && (
                                    <p className="text-xs text-red-500 mt-1">{errors.pincode.message}</p>
                                )}
                            </div>

                            {/* Bio */}
                            <div>
                                <label className="text-sm font-medium mb-1.5 block">
                                    Bio <span className="text-muted-foreground">(optional)</span>
                                </label>
                                <div className="relative">
                                    <FileText className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                                    <textarea
                                        {...register("bio")}
                                        placeholder="Tell buyers a bit about yourself..."
                                        rows={3}
                                        maxLength={300}
                                        className="w-full pl-10 pr-4 py-3 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all resize-none"
                                    />
                                </div>
                                {errors.bio && (
                                    <p className="text-xs text-red-500 mt-1">{errors.bio.message}</p>
                                )}
                            </div>

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full h-12 bg-gradient-primary text-white font-semibold rounded-xl shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-300 hover:-translate-y-0.5 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                            >
                                {isSubmitting ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                ) : (
                                    <>
                                        Save & Continue
                                        <ArrowRight className="w-4 h-4" />
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}

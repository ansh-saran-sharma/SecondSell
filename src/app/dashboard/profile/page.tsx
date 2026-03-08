"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { editProfileSchema, type EditProfileInput } from "@/validators/user.schema";
import {
    User,
    Phone,
    MapPin,
    FileText,
    Loader2,
    CheckCircle2,
    Shield,
    AlertTriangle,
    Camera,
    Mail,
    Calendar,
    Save,
} from "lucide-react";
import { INDIAN_STATES } from "@/lib/constants";

interface ProfileData {
    displayName: string;
    bio: string;
    avatarUrl: string | null;
    city: string;
    state: string;
    pincode: string;
}

export default function ProfilePage() {
    const { user, isAuthenticated, isLoading: authLoading, refreshSession } = useAuth();
    const router = useRouter();
    const [profileData, setProfileData] = useState<ProfileData | null>(null);
    const [isLoadingProfile, setIsLoadingProfile] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isDirty },
    } = useForm<EditProfileInput>({
        resolver: zodResolver(editProfileSchema),
    });

    // Redirect if not logged in
    useEffect(() => {
        if (!authLoading && !isAuthenticated) {
            router.push("/login");
        }
    }, [authLoading, isAuthenticated, router]);

    // Fetch profile data
    useEffect(() => {
        if (!isAuthenticated || !user?.id) return;

        async function fetchProfile() {
            try {
                const res = await fetch("/api/profile");
                if (res.ok) {
                    const data = await res.json();
                    setProfileData(data);
                    reset({
                        displayName: data.displayName || "",
                        city: data.city || "",
                        state: data.state || "",
                        pincode: data.pincode || "",
                        bio: data.bio || "",
                    });
                }
            } catch (error) {
                console.error("Failed to fetch profile:", error);
            } finally {
                setIsLoadingProfile(false);
            }
        }

        fetchProfile();
    }, [isAuthenticated, user?.id, reset]);

    const onSubmit = async (data: EditProfileInput) => {
        setIsSaving(true);
        setSaveSuccess(false);
        try {
            const res = await fetch("/api/profile", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            });

            if (res.ok) {
                setSaveSuccess(true);
                await refreshSession();
                setTimeout(() => setSaveSuccess(false), 3000);
            }
        } catch (error) {
            console.error("Failed to save profile:", error);
        } finally {
            setIsSaving(false);
        }
    };

    if (authLoading || isLoadingProfile) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950/50">
            <div className="max-w-4xl mx-auto px-4 py-8 lg:py-12">
                {/* Page Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold mb-2">Profile Settings</h1>
                    <p className="text-muted-foreground">
                        Manage your personal info, verification status, and preferences
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Side Panel — Verification Status */}
                    <div className="lg:col-span-1 space-y-4">
                        {/* User Card */}
                        <div className="rounded-2xl border bg-card p-6 text-center">
                            <div className="relative inline-block group mb-3">
                                {user?.image ? (
                                    <img
                                        src={user.image}
                                        alt=""
                                        className="w-20 h-20 rounded-full object-cover border-4 border-primary/20 mx-auto"
                                    />
                                ) : (
                                    <div className="w-20 h-20 rounded-full bg-gradient-primary flex items-center justify-center text-white text-2xl font-bold mx-auto">
                                        {(user?.name || user?.email)?.[0]?.toUpperCase() || "U"}
                                    </div>
                                )}
                                <button className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center shadow-lg text-xs">
                                    <Camera className="w-3.5 h-3.5" />
                                </button>
                            </div>
                            <h2 className="font-bold text-lg">{profileData?.displayName || user?.name || "User"}</h2>
                            <p className="text-xs text-muted-foreground">{user?.email}</p>
                        </div>

                        {/* Verification Status */}
                        <div className="rounded-2xl border bg-card p-5">
                            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
                                <Shield className="w-4 h-4 text-primary" />
                                Verification Status
                            </h3>
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-sm">
                                        <Mail className="w-4 h-4 text-muted-foreground" />
                                        Email
                                    </div>
                                    <span className="flex items-center gap-1 text-xs font-medium text-emerald-600">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        Verified
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-sm">
                                        <Phone className="w-4 h-4 text-muted-foreground" />
                                        Phone
                                    </div>
                                    {user?.phoneVerified ? (
                                        <span className="flex items-center gap-1 text-xs font-medium text-emerald-600">
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                            Verified
                                        </span>
                                    ) : (
                                        <button
                                            onClick={() => router.push("/verify-phone")}
                                            className="flex items-center gap-1 text-xs font-medium text-amber-600 hover:text-amber-700"
                                        >
                                            <AlertTriangle className="w-3.5 h-3.5" />
                                            Verify Now
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Account Info */}
                        <div className="rounded-2xl border bg-card p-5">
                            <h3 className="font-semibold text-sm mb-3">Account</h3>
                            <div className="space-y-2.5 text-sm text-muted-foreground">
                                <div className="flex items-center gap-2">
                                    <Calendar className="w-4 h-4" />
                                    <span>Member since {new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Shield className="w-4 h-4" />
                                    <span className="capitalize">{user?.role?.toLowerCase() || "buyer"}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Main Form */}
                    <div className="lg:col-span-2">
                        <div className="rounded-2xl border bg-card p-6 sm:p-8">
                            <h2 className="text-lg font-bold mb-6">Personal Information</h2>

                            {saveSuccess && (
                                <div className="mb-6 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400 animate-fade-in">
                                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                                    Profile updated successfully!
                                </div>
                            )}

                            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                                {/* Display Name */}
                                <div>
                                    <label className="text-sm font-medium mb-1.5 block">Display Name</label>
                                    <div className="relative">
                                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                        <input
                                            {...register("displayName")}
                                            className="w-full h-11 pl-10 pr-4 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                        />
                                    </div>
                                    {errors.displayName && (
                                        <p className="text-xs text-red-500 mt-1">{errors.displayName.message}</p>
                                    )}
                                </div>

                                {/* City + State */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-sm font-medium mb-1.5 block">City</label>
                                        <div className="relative">
                                            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                            <input
                                                {...register("city")}
                                                className="w-full h-11 pl-10 pr-4 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                            />
                                        </div>
                                        {errors.city && <p className="text-xs text-red-500 mt-1">{errors.city.message}</p>}
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium mb-1.5 block">State</label>
                                        <select
                                            {...register("state")}
                                            className="w-full h-11 px-4 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 appearance-none cursor-pointer"
                                        >
                                            <option value="">Select state</option>
                                            {INDIAN_STATES.map((s) => (
                                                <option key={s} value={s}>{s}</option>
                                            ))}
                                        </select>
                                        {errors.state && <p className="text-xs text-red-500 mt-1">{errors.state.message}</p>}
                                    </div>
                                </div>

                                {/* Pincode */}
                                <div>
                                    <label className="text-sm font-medium mb-1.5 block">Pincode</label>
                                    <input
                                        {...register("pincode")}
                                        maxLength={6}
                                        className="w-full h-11 px-4 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                    />
                                    {errors.pincode && <p className="text-xs text-red-500 mt-1">{errors.pincode.message}</p>}
                                </div>

                                {/* Bio */}
                                <div>
                                    <label className="text-sm font-medium mb-1.5 block">Bio</label>
                                    <div className="relative">
                                        <FileText className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                                        <textarea
                                            {...register("bio")}
                                            rows={3}
                                            maxLength={300}
                                            className="w-full pl-10 pr-4 py-3 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all resize-none"
                                        />
                                    </div>
                                    {errors.bio && <p className="text-xs text-red-500 mt-1">{errors.bio.message}</p>}
                                </div>

                                {/* Submit */}
                                <div className="flex justify-end pt-2">
                                    <button
                                        type="submit"
                                        disabled={isSaving || !isDirty}
                                        className="px-6 h-11 bg-gradient-primary text-white font-semibold rounded-xl shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-300 hover:-translate-y-0.5 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                                    >
                                        {isSaving ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <Save className="w-4 h-4" />
                                        )}
                                        Save Changes
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

"use client";

import { useSession, signIn, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useCallback } from "react";

export function useAuth() {
    const { data: session, status, update } = useSession();
    const router = useRouter();

    const isLoading = status === "loading";
    const isAuthenticated = status === "authenticated";
    const user = session?.user ?? null;

    const login = useCallback(
        async (provider: "google" | "apple" | "facebook" | "resend", options?: { email?: string }) => {
            const result = await signIn(provider, {
                callbackUrl: "/",
                ...(provider === "resend" && options?.email ? { email: options.email } : {}),
            });
            return result;
        },
        []
    );

    const logout = useCallback(async () => {
        await signOut({ callbackUrl: "/" });
    }, []);

    const requireAuth = useCallback(
        (redirectTo?: string) => {
            if (!isLoading && !isAuthenticated) {
                router.push(`/login${redirectTo ? `?callbackUrl=${encodeURIComponent(redirectTo)}` : ""}`);
                return false;
            }
            return isAuthenticated;
        },
        [isLoading, isAuthenticated, router]
    );

    const requireProfile = useCallback(() => {
        if (isAuthenticated && user && !user.profileComplete) {
            router.push("/complete-profile");
            return false;
        }
        return true;
    }, [isAuthenticated, user, router]);

    return {
        session,
        user,
        isLoading,
        isAuthenticated,
        login,
        logout,
        requireAuth,
        requireProfile,
        refreshSession: update,
    };
}

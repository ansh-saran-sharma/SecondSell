import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import Resend from "next-auth/providers/resend";
import { prisma } from "@/lib/prisma";
import type { UserRole } from "@prisma/client";

declare module "next-auth" {
    interface Session {
        user: {
            id: string;
            email: string;
            name?: string | null;
            image?: string | null;
            role: UserRole;
            phoneVerified: boolean;
            profileComplete: boolean;
        };
    }
}

// Calculate session length from env, default back to 20 days if missing
const sessionDays = parseInt(process.env.SESSION_MAX_AGE_DAYS || "20", 10);
const SESSION_MAX_AGE = sessionDays * 24 * 60 * 60;

export const { handlers, auth, signIn, signOut } = NextAuth({
    adapter: PrismaAdapter(prisma),
    session: {
        strategy: "database",
        maxAge: SESSION_MAX_AGE,
        updateAge: 24 * 60 * 60, // Refresh the session timestamp once per day
    },
    pages: {
        signIn: "/login",
        error: "/login",
        newUser: "/complete-profile",
    },
    providers: [
        Resend({
            apiKey: process.env.AUTH_RESEND_KEY,
            from: process.env.EMAIL_FROM || "noreply@secondsell.in",
        }),
    ],
    callbacks: {
        async session({ session, user }) {
            if (session.user) {
                // Fetch full user data including profile
                const dbUser = await prisma.user.findUnique({
                    where: { id: user.id },
                    include: { profile: true },
                });

                if (dbUser) {
                    // Block banned users from accessing the app
                    if (dbUser.bannedAt) {
                        session.user.id = "";
                        return session;
                    }

                    session.user.id = dbUser.id;
                    session.user.role = dbUser.role;
                    session.user.phoneVerified = dbUser.phoneVerified;
                    session.user.profileComplete = !!(
                        dbUser.profile?.displayName &&
                        dbUser.profile?.city &&
                        dbUser.profile?.pincode
                    );
                }
            }
            return session;
        },
    },
    events: {
        async createUser({ user }) {
            // Auto-create a UserProfile when a new user signs up
            if (user.id) {
                await prisma.userProfile.create({
                    data: {
                        userId: user.id,
                        displayName: user.name || null,
                        avatarUrl: user.image || null,
                    },
                });
            }
        },
    },
});

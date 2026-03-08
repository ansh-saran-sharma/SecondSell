import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import Google from "next-auth/providers/google";
import Apple from "next-auth/providers/apple";
import Facebook from "next-auth/providers/facebook";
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

export const { handlers, auth, signIn, signOut } = NextAuth({
    adapter: PrismaAdapter(prisma),
    session: { strategy: "database" },
    pages: {
        signIn: "/login",
        error: "/login",
        newUser: "/complete-profile",
    },
    providers: [
        Google({
            clientId: process.env.AUTH_GOOGLE_ID,
            clientSecret: process.env.AUTH_GOOGLE_SECRET,
            allowDangerousEmailAccountLinking: true,
        }),
        Apple({
            clientId: process.env.AUTH_APPLE_ID,
            clientSecret: process.env.AUTH_APPLE_SECRET,
            allowDangerousEmailAccountLinking: true,
        }),
        Facebook({
            clientId: process.env.AUTH_FACEBOOK_ID,
            clientSecret: process.env.AUTH_FACEBOOK_SECRET,
            allowDangerousEmailAccountLinking: true,
        }),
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

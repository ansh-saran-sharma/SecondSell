import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Routes that require authentication
const protectedRoutes = ["/dashboard", "/sell", "/orders", "/profile"];
// Routes that only admin can access
const adminRoutes = ["/admin"];

export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // Check if the route requires auth
    const isProtectedRoute = protectedRoutes.some((route) =>
        pathname.startsWith(route)
    );
    const isAdminRoute = adminRoutes.some((route) =>
        pathname.startsWith(route)
    );

    if (isProtectedRoute || isAdminRoute) {
        // Since the app uses database sessions (not JWT), we can't use standard NextAuth auth() on the Edge.
        // Instead, we check if the session cookie exists to provide a fast redirect before page loads.
        const token = 
            request.cookies.get("__Secure-next-auth.session-token") ||
            request.cookies.get("next-auth.session-token");

        if (!token) {
            const loginUrl = new URL("/login", request.url);
            loginUrl.searchParams.set("callbackUrl", pathname);
            return NextResponse.redirect(loginUrl);
        }
    }

    // Role-based auth (admin) is handled in the layouts/pages themselves, 
    // or we'd need a JWT to decode it here.

    return NextResponse.next();
}

export const config = {
    matcher: [
        /*
         * Match all request paths except:
         * - api routes (handled separately)
         * - _next/static (static files)
         * - _next/image (image optimization)
         * - favicon.ico
         * - public files
         */
        "/((?!api|_next/static|_next/image|favicon.ico|.*\\..*$).*)",
    ],
};

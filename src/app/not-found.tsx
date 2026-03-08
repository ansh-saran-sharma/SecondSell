import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";

export default function NotFound() {
    return (
        <div className="min-h-[60vh] flex items-center justify-center px-4">
            <div className="text-center animate-fade-in">
                <div className="text-8xl font-black text-gradient mb-4">404</div>
                <h1 className="text-2xl font-bold mb-2">Page Not Found</h1>
                <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                    The page you&rsquo;re looking for doesn&rsquo;t exist or has been moved.
                    Try searching for what you need.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 px-6 py-2.5 bg-gradient-primary text-white font-medium rounded-xl shadow-md hover:opacity-90 transition-opacity"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Go Home
                    </Link>
                    <Link
                        href="/browse"
                        className="inline-flex items-center gap-2 px-6 py-2.5 border rounded-xl font-medium hover:bg-accent transition-colors"
                    >
                        <Search className="w-4 h-4" />
                        Browse Listings
                    </Link>
                </div>
            </div>
        </div>
    );
}

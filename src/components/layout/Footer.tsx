import Link from "next/link";
import {
    ShoppingBag,
    Mail,
    Phone,
    MapPin,
    Facebook,
    Twitter,
    Instagram,
} from "lucide-react";

const footerLinks = {
    marketplace: [
        { name: "Browse Listings", href: "/browse" },
        { name: "How It Works", href: "/how-it-works" },
        { name: "Sell an Item", href: "/sell" },
        { name: "Pricing", href: "/pricing" },
    ],
    categories: [
        { name: "Electronics", href: "/browse/electronics" },
        { name: "Furniture & Home", href: "/browse/furniture-home" },
        { name: "Clothing", href: "/browse/clothing-accessories" },
        { name: "Books & Media", href: "/browse/books-stationery-media" },
        { name: "Sports", href: "/browse/sports-outdoors" },
    ],
    support: [
        { name: "Help Center", href: "/help" },
        { name: "Safety Tips", href: "/safety" },
        { name: "Contact Us", href: "/contact" },
        { name: "Report an Issue", href: "/report" },
    ],
    legal: [
        { name: "Terms of Service", href: "/terms" },
        { name: "Privacy Policy", href: "/privacy" },
        { name: "Refund Policy", href: "/refund-policy" },
        { name: "Escrow Policy", href: "/escrow-policy" },
    ],
};

export function Footer() {
    return (
        <footer className="bg-gray-950 text-gray-300">
            {/* Main footer */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8 lg:gap-12">
                    {/* Brand */}
                    <div className="col-span-2 md:col-span-3 lg:col-span-1">
                        <Link href="/" className="flex items-center gap-2 mb-4">
                            <div className="w-9 h-9 rounded-xl bg-gradient-primary flex items-center justify-center">
                                <ShoppingBag className="w-5 h-5 text-white" />
                            </div>
                            <span className="text-xl font-bold text-white">
                                Second<span className="text-orange-400">Sell</span>
                            </span>
                        </Link>
                        <p className="text-sm text-gray-400 mb-6 max-w-xs">
                            India&rsquo;s trusted marketplace for pre-owned goods. Buy and
                            sell with escrow protection.
                        </p>
                        <div className="space-y-2 text-sm">
                            <a
                                href="mailto:support@secondsell.in"
                                className="flex items-center gap-2 hover:text-white transition-colors"
                            >
                                <Mail className="w-4 h-4" />
                                support@secondsell.in
                            </a>
                            <div className="flex items-center gap-2">
                                <Phone className="w-4 h-4" />
                                +91 98765 43210
                            </div>
                            <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4" />
                                Bangalore, India
                            </div>
                        </div>
                    </div>

                    {/* Links */}
                    <div>
                        <h3 className="text-sm font-semibold text-white mb-4">Marketplace</h3>
                        <ul className="space-y-2.5">
                            {footerLinks.marketplace.map((link) => (
                                <li key={link.name}>
                                    <Link
                                        href={link.href}
                                        className="text-sm hover:text-white transition-colors"
                                    >
                                        {link.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div>
                        <h3 className="text-sm font-semibold text-white mb-4">Categories</h3>
                        <ul className="space-y-2.5">
                            {footerLinks.categories.map((link) => (
                                <li key={link.name}>
                                    <Link
                                        href={link.href}
                                        className="text-sm hover:text-white transition-colors"
                                    >
                                        {link.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div>
                        <h3 className="text-sm font-semibold text-white mb-4">Support</h3>
                        <ul className="space-y-2.5">
                            {footerLinks.support.map((link) => (
                                <li key={link.name}>
                                    <Link
                                        href={link.href}
                                        className="text-sm hover:text-white transition-colors"
                                    >
                                        {link.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div>
                        <h3 className="text-sm font-semibold text-white mb-4">Legal</h3>
                        <ul className="space-y-2.5">
                            {footerLinks.legal.map((link) => (
                                <li key={link.name}>
                                    <Link
                                        href={link.href}
                                        className="text-sm hover:text-white transition-colors"
                                    >
                                        {link.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>

            {/* Bottom bar */}
            <div className="border-t border-gray-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <p className="text-sm text-gray-500">
                        © {new Date().getFullYear()} SecondSell. All rights reserved.
                    </p>
                    <div className="flex items-center gap-4">
                        <a href="#" className="text-gray-500 hover:text-white transition-colors">
                            <Facebook className="w-5 h-5" />
                        </a>
                        <a href="#" className="text-gray-500 hover:text-white transition-colors">
                            <Twitter className="w-5 h-5" />
                        </a>
                        <a href="#" className="text-gray-500 hover:text-white transition-colors">
                            <Instagram className="w-5 h-5" />
                        </a>
                    </div>
                </div>
            </div>
        </footer>
    );
}

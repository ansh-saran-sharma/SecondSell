import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Providers } from "@/components/layout/Providers";

const inter = Inter({
    subsets: ["latin"],
    variable: "--font-inter",
});

export const metadata: Metadata = {
    title: {
        default: "SecondSell — India's Marketplace for Pre-Owned Goods",
        template: "%s | SecondSell",
    },
    description:
        "Buy and sell pre-owned items safely on India's trusted C2C marketplace. Escrow-protected payments, verified sellers, and fast shipping across India.",
    keywords: [
        "second hand",
        "used items",
        "marketplace",
        "buy sell",
        "pre-owned",
        "India",
        "C2C",
        "secondsell",
    ],
    openGraph: {
        title: "SecondSell — India's Marketplace for Pre-Owned Goods",
        description:
            "Buy and sell pre-owned items safely with escrow-protected payments.",
        type: "website",
        locale: "en_IN",
        siteName: "SecondSell",
    },
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body className={`${inter.variable} font-sans antialiased`}>
                <Providers>
                    <div className="flex min-h-screen flex-col">
                        <Header />
                        <main className="flex-1">{children}</main>
                        <Footer />
                    </div>
                </Providers>
            </body>
        </html>
    );
}

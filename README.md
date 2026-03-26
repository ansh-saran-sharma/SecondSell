# SecondSell — India's C2C Marketplace for Pre-Owned Goods

A full-stack marketplace application built with **Next.js 16**, **Prisma**, **PostgreSQL**, and **TypeScript** for buying and selling second-hand items across India. Features AI-powered listing creation, escrow-protected payments, integrated shipping, dispute resolution, and a comprehensive admin panel.

---

## 🌟 Platform Overview

**SecondSell** is a trusted online marketplace where anyone in India can buy and sell pre-owned goods — from smartphones and laptops to furniture and fashion — safely and conveniently.

### What makes SecondSell different?

🛡️ **Your money is always protected.**
When you buy something, your payment is held safely by the platform — not sent directly to the seller. You only release the funds after you've received and inspected the item. If something is wrong, you get a refund. This is called **escrow protection**, and it means zero risk for buyers.

🤖 **Selling is effortless with AI.**
Just snap a photo of your item and our AI (powered by Google Gemini) will automatically write a professional title and description for you. No more staring at a blank text box wondering what to type.

🚚 **Shipping is built right in.**
Sellers don't need to figure out courier services on their own. SecondSell integrates directly with India's largest shipping network (Shiprocket) to handle pickup, tracking, and delivery — all visible inside the app for both buyer and seller.

📱 **A 7-day inspection window.**
After your item is delivered, you get a full **7 days** to inspect it. If everything checks out, confirm receipt and the seller gets paid. If not, raise a dispute and the platform steps in to resolve it fairly.

💰 **Transparent and fair pricing.**
Buyers pay exactly the listed price — nothing extra. Sellers see exactly how much they'll receive after a small 5% platform commission (+ GST), shown upfront before they even list.

### What can you do on SecondSell?

#### 🛒 As a Buyer

- **Browse & Discover** — Explore thousands of listings using powerful search and filters (category, condition, city, price range). Star your favourites to revisit later.
- **View Listing Details** — See high-quality photos, read detailed product descriptions, check the item's condition, and learn about the seller — all on one page.
- **Safe Checkout** — Pay securely via UPI, cards, or net banking. Your money is held in escrow — the seller never touches it until you're satisfied.
- **Track Your Order** — Follow your shipment in real time with a step-by-step tracking timeline (Picked Up → In Transit → Out for Delivery → Delivered).
- **Inspect & Confirm** — Once delivered, you get 7 full days to inspect the item. Happy? Hit "Confirm Delivery" and the seller gets paid. Not happy? Raise a dispute directly from your order page.
- **Your Dashboard** — One place to see all your orders, favourite items, disputes, and profile settings.

#### 💰 As a Seller

- **List in Seconds with AI** — Upload a photo and our AI instantly generates a professional title, description, and even suggests a fair price. Just review, adjust if needed, and publish.
- **Manage Your Shop** — Your dashboard shows all your listings (active, sold, draft) with options to edit, delete, or promote any item to boost its visibility.
- **Hassle-Free Shipping** — When someone buys your item, create a shipment right from the dashboard. A courier picks it up from your doorstep. Download the shipping label, stick it on the box, and you're done.
- **Guaranteed Payouts** — Once the buyer confirms receipt (or after 7 days automatically), the money is released to you. You always see exactly what you'll earn — commission and GST are shown before you list.
- **Seller Profile** — Buyers can visit your public profile to see your ratings, reviews, verification status, and all your active listings. A strong profile builds trust and drives more sales.

#### 🔧 As an Admin

- **Live Dashboard** — See platform-wide stats at a glance: total users, active listings, total revenue, commission earned, and open disputes.
- **User Management** — Search for any user by email, name, or phone. Ban bad actors or unban users, with every action logged for accountability.
- **Listing Moderation** — Browse all listings on the platform. Remove inappropriate ones or restore listings that were flagged by mistake.
- **Order Management** — View every order's full lifecycle — buyer, seller, payment status, shipment tracking, and dispute info. If necessary, manually release escrowed funds to the seller with one click.
- **Dispute Resolution** — Review disputes raised by buyers. View evidence from both sides and resolve with a full refund, partial refund, or release to seller.
- **Reviews & Testimonials** — Moderate platform reviews and choose which ones to feature on the homepage.
- **Platform Configuration** — Adjust commission rates, escrow auto-release timer, rate limits, and other platform settings on the fly — no code changes or redeployments needed.

## ✨ Features

### For Buyers
- **Browse & Search** — Full-text search (PostgreSQL `tsvector` + GIN), category/subcategory/condition/city/price filters
- **Favourites** — Save items across sessions, dedicated favourites dashboard
- **Secure Payments** — Razorpay checkout with escrow protection (funds held until delivery confirmed)
- **Order Tracking** — Real-time shipment tracking via Shiprocket, delivery confirmation
- **Dispute Resolution** — 3-tier system (auto-resolve, seller evidence, admin adjudication) with evidence upload
- **Notifications** — In-app (badge + dropdown), email (Resend), SMS (Stubbed)
- **Platform Reviews** — Read verified testimonials and share your own experience.

### For Sellers
- **AI-Powered Listings** — Upload a photo; Gemini AI generates title, description, category, condition, and price suggestion
- **Dashboard** — Manage listings (create/edit/delete), view orders, ship items, track payouts
- **Shipping Integration** — Create shipments, assign courier, download labels, auto-release escrow after 7 days
- **Commission System** — Transparent 5% seller commission + 18% GST, shown at listing time
- **Promoted Listings** — Boost item visibility and search ranking using paid promotions.

### For Admins (`/admin`)
- **KPI Dashboard** — Users, listings, orders, revenue (with commission breakdown), open disputes
- **User Management** — Search by email/phone/name, ban/unban with audit logging
- **Listing Moderation** — Remove/restore listings, status filtering
- **Order Lifecycle** — Full view with buyer/seller/shipment/dispute data, manual escrow release
- **Dispute Queue** — Inline resolution buttons (Full Refund / Partial Refund / Release to Seller)
- **Reviews Management** — Moderate user testimonials and toggle their `isFeatured` status for the homepage
- **Site Configuration** — Runtime-editable platform settings (commission rates, escrow timer, rate limits)

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Next.js 16 (App Router, Turbopack) |
| **Language** | TypeScript |
| **Database** | PostgreSQL + Prisma ORM |
| **Auth** | NextAuth.js (Google OAuth + Email magic link) |
| **Payments** | Razorpay (webhook-verified with HMAC-SHA256) |
| **Shipping** | Shiprocket API (mocked in dev) |
| **AI** | Google Gemini (listing auto-generation) |
| **Storage** | Supabase Storage (image uploads) |
| **Email** | Resend (transactional emails) |
| **SMS** | Stubbed (Pending integration) |
| **Styling** | Tailwind CSS 4 + custom design system |
| **Theme** | next-themes (light/dark mode) |

---

## 📁 Project Structure

```
src/
├── app/                        # Next.js App Router pages
│   ├── admin/                  # Admin panel (layout + 5 pages)
│   ├── api/                    # 37 API route handlers
│   │   ├── admin/              # Admin APIs (stats, users, listings, orders, disputes, reviews, config)
│   │   ├── ai/                 # AI listing generation (Gemini)
│   │   ├── auth/               # Auth (NextAuth, send-otp, verify-otp)
│   │   ├── disputes/           # Dispute CRUD + evidence + resolution
│   │   ├── listings/           # Listing CRUD + images + publish + favourites
│   │   ├── notifications/      # Notification list + mark read
│   │   ├── orders/             # Order CRUD + confirm delivery
│   │   ├── payments/           # Razorpay webhook
│   │   ├── sellers/            # Public seller profile
│   │   └── shipping/           # Shiprocket (create, track, label, webhook)
│   ├── browse/                 # Search & filter page
│   ├── checkout/               # Checkout flow
│   ├── dashboard/              # User dashboard (listings, orders, disputes, profile, favourites)
│   ├── listing/[id]/           # Listing detail page
│   ├── seller/[id]/            # Seller profile page
│   └── sell/                   # Create listing page (with AI)
├── components/
│   └── layout/                 # Header (with notification dropdown), Footer, Providers
├── hooks/                      # useAuth hook
├── lib/                        # Core libraries
│   ├── auth.ts                 # NextAuth configuration
│   ├── prisma.ts               # Prisma client singleton
│   ├── commission.ts           # Commission calculation (5% + 18% GST)
│   ├── config.ts               # Runtime platform config (SiteConfig DB + defaults)
│   ├── constants.ts            # App-wide constants (states, image limits, etc.)
│   ├── shiprocket.ts           # Shiprocket API client
│   ├── razorpay.ts             # Razorpay API client
│   ├── notifications.ts        # Multi-channel notification service
│   ├── otp-store.ts            # In-memory OTP storage + expiry
│   ├── rate-limit.ts           # In-memory rate limiter (5 tiers)
│   ├── webhook-verify.ts       # Webhook signature verification
│   ├── image-validation.ts     # Image upload validation + EXIF strip
│   ├── sanitize.ts             # Input sanitization utilities
│   └── utils.ts                # Shared utility functions (cn, formatters)
├── validators/                 # Zod schemas
└── types/                      # TypeScript type extensions
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** 18+
- **PostgreSQL** 14+
- **npm** or **pnpm**

### 1. Clone & Install

```bash
git clone https://github.com/your-org/secondsell.git
cd secondsell
npm install
```

### 2. Environment Variables

Create `.env` from the template:

```env
# Database
DATABASE_URL="postgresql://user:pass@localhost:5432/secondsell"

# Auth
NEXTAUTH_SECRET="your-secret-here"
NEXTAUTH_URL="http://localhost:3000"
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."

# Payments (Razorpay)
RAZORPAY_KEY_ID="rzp_test_..."
RAZORPAY_KEY_SECRET="..."
RAZORPAY_WEBHOOK_SECRET="..."

# Shipping (Shiprocket)
SHIPROCKET_EMAIL="..."
SHIPROCKET_PASSWORD="..."
SHIPROCKET_WEBHOOK_TOKEN="..."

# Storage (Supabase)
NEXT_PUBLIC_SUPABASE_URL="https://xxx.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="..."

# AI (Google Gemini)
GEMINI_API_KEY="..."

# Email (Resend) — optional in dev
RESEND_API_KEY="..."
RESEND_FROM_EMAIL="noreply@secondsell.in"


```

### 3. Database Setup

```bash
npx prisma migrate deploy
npx prisma generate
npx prisma db seed       # Optional: seed categories
```

### 4. Run Development Server

```bash
npm run dev
# Open http://localhost:3000
```

### 5. Build for Production

```bash
npm run build
npm start
```

---

## 🔒 Security

| Feature | Implementation |
|---------|---------------|
| **Rate Limiting** | In-memory sliding window (5 tiers: API 100/min, auth 5/min, write 20/min, upload 10/min, webhook 200/min) |
| **Security Headers** | HSTS, X-Frame-Options DENY, CSP, Permissions-Policy, nosniff |
| **Webhook Verification** | Razorpay HMAC-SHA256 (timing-safe), Shiprocket IP allowlist |
| **Image Validation** | MIME whitelist, magic byte check, EXIF/GPS stripping |
| **Input Sanitization** | HTML stripping, length limits, type validation, enum guards |
| **Auth** | NextAuth.js with JWT + session callbacks, ADMIN role guard |

---

## 💰 Business Logic

### Commission Structure
```
Seller Commission = Item Price × 5%
GST on Commission = Commission × 18%
Seller Payout = Item Price − Commission − GST
Platform Fee = Commission + GST
```

### Escrow Flow
```
1. Buyer pays → funds held in escrow (PENDING_PAYMENT → PAID_PENDING_SHIPMENT)
2. Seller ships → tracking begins (→ SHIPPED → IN_TRANSIT → DELIVERED)
3. Buyer confirms receipt → payout to seller (→ BUYER_CONFIRMED → ESCROW_RELEASED)
   OR 7-day auto-release if buyer doesn't respond
4. Buyer disputes → 3-tier resolution:
   - Tier 1: Auto-resolve (NOT_DELIVERED past ETA → instant refund)
   - Tier 2: Seller evidence → escalate to manual review
   - Tier 3: Admin resolves (refund full/partial or release to seller)
```

---

## 📊 API Reference (37 Routes)

| Category | Endpoints |
|----------|-----------|
| **Auth** | `[...nextauth]`, `send-otp`, `verify-otp` |
| **Profile** | `GET/PATCH /profile`, `POST /profile/complete` |
| **Listings** | `GET/POST /listings`, `GET/PATCH/DELETE /listings/[id]`, `POST /listings/[id]/images`, `POST /listings/[id]/publish`, `GET/POST /listings/[id]/favorite`, `GET /listings/featured`, `GET /listings/mine` |
| **Categories** | `GET /categories` |
| **Sellers** | `GET /sellers/[id]` (public profile + active listings) |
| **Favourites** | `GET /favorites` |
| **Orders** | `GET/POST /orders`, `GET /orders/[id]`, `POST /orders/[id]/confirm` |
| **Payments** | `POST /payments/webhook` (Razorpay) |
| **Shipping** | `POST /shipping/create-shipment`, `GET /shipping/[orderId]`, `GET /shipping/[orderId]/label`, `POST /shipping/webhook` (Shiprocket) |
| **Notifications** | `GET/PATCH /notifications`, `PATCH /notifications/[id]` |
| **Disputes** | `GET/POST /disputes`, `GET /disputes/[id]`, `POST /disputes/[id]/evidence`, `POST /disputes/[id]/resolve` |
| **AI** | `POST /ai/describe` (Google Gemini multimodal) |
| **Admin** | `GET /admin/stats`, `GET/PATCH /admin/users`, `GET/PATCH /admin/listings`, `GET/PATCH /admin/orders` (+ manual escrow release), `GET /admin/disputes`, `GET/PATCH /admin/reviews`, `GET/PATCH /admin/config` |

---

## 🎨 Pages (22 Routes)

| Page | Description |
|------|------------|
| `/` | SSR homepage with hero, stats, categories, featured listings, testimonials |
| `/browse` | Search & filter with FTS, pagination, favourites |
| `/listing/[id]` | Listing detail with gallery, seller info, Buy Now |
| `/seller/[id]` | Seller public profile with stats, ratings, and active listings |
| `/sell` | Create listing with AI auto-generation (Gemini) |
| `/login` | Google OAuth + email magic link |
| `/verify-phone` | Phone OTP verification |
| `/complete-profile` | Profile setup (name, city, UPI) |
| `/checkout` | Payment + address form with escrow trust badges |
| `/order-confirmation` | Post-payment success |
| `/dashboard/listings` | Seller's listings manager |
| `/dashboard/orders` | Buyer/seller orders with toggle |
| `/dashboard/orders/[id]` | Order detail with tracking timeline + dispute form |
| `/dashboard/favourites` | Saved items |
| `/dashboard/disputes` | Dispute history |
| `/dashboard/profile` | Edit profile |
| `/admin` | KPI dashboard (6 cards + recent orders) |
| `/admin/users` | User table with ban/unban |
| `/admin/listings` | Listing moderation |
| `/admin/orders` | Order lifecycle view + manual escrow release |
| `/admin/disputes` | Dispute queue with resolution |
| `/admin/reviews` | Reviews & testimonials manager |

---

## 📜 License

MIT © 2025 SecondSell

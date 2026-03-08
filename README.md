# SecondSell — India's C2C Marketplace for Pre-Owned Goods

A full-stack marketplace application built with **Next.js 16**, **Prisma**, **PostgreSQL**, and **TypeScript** for buying and selling second-hand items across India. Features AI-powered listing creation, escrow-protected payments, integrated shipping, dispute resolution, and a comprehensive admin panel.

---

## ✨ Features

### For Buyers
- **Browse & Search** — Full-text search (PostgreSQL `tsvector` + GIN), category/subcategory/condition/city/price filters
- **Favourites** — Save items across sessions, dedicated favourites dashboard
- **Secure Payments** — Razorpay checkout with escrow protection (funds held until delivery confirmed)
- **Order Tracking** — Real-time shipment tracking via Shiprocket, delivery confirmation
- **Dispute Resolution** — 3-tier system (auto-resolve, seller evidence, admin adjudication) with evidence upload
- **Notifications** — In-app (badge + dropdown), email (Resend), SMS (MSG91)

### For Sellers
- **AI-Powered Listings** — Upload a photo; Gemini AI generates title, description, category, condition, and price suggestion
- **Dashboard** — Manage listings (create/edit/delete), view orders, ship items, track payouts
- **Shipping Integration** — Create shipments, assign courier, download labels, auto-release escrow after 48h
- **Commission System** — Transparent 5% seller commission + 18% GST, shown at listing time

### For Admins (`/admin`)
- **KPI Dashboard** — Users, listings, orders, revenue (with commission breakdown), open disputes
- **User Management** — Search by email/phone/name, ban/unban with audit logging
- **Listing Moderation** — Remove/restore listings, status filtering
- **Order Lifecycle** — Full view with buyer/seller/shipment/dispute data
- **Dispute Queue** — Inline resolution buttons (Full Refund / Partial Refund / Release to Seller)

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
| **SMS** | MSG91 (OTP + notifications) |
| **Styling** | Tailwind CSS 4 + custom design system |
| **Theme** | next-themes (light/dark mode) |

---

## 📁 Project Structure

```
src/
├── app/                        # Next.js App Router pages
│   ├── admin/                  # Admin panel (layout + 5 pages)
│   ├── api/                    # 33 API route handlers
│   │   ├── admin/              # Admin APIs (stats, users, listings, orders, disputes)
│   │   ├── auth/               # Auth (NextAuth, send-otp, verify-otp)
│   │   ├── disputes/           # Dispute CRUD + evidence + resolution
│   │   ├── listings/           # Listing CRUD + images + favourites
│   │   ├── notifications/      # Notification list + mark read
│   │   ├── orders/             # Order CRUD + confirm delivery
│   │   ├── payments/           # Razorpay webhook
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
│   ├── shiprocket.ts           # Shiprocket API client
│   ├── notifications.ts        # Multi-channel notification service
│   ├── rate-limit.ts           # In-memory rate limiter (5 tiers)
│   ├── webhook-verify.ts       # Webhook signature verification
│   ├── image-validation.ts     # Image upload validation + EXIF strip
│   └── sanitize.ts             # Input sanitization utilities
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

# SMS (MSG91) — optional in dev
MSG91_AUTH_KEY="..."
MSG91_TEMPLATE_ID="..."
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
   OR 48h auto-release if buyer doesn't respond
4. Buyer disputes → 3-tier resolution:
   - Tier 1: Auto-resolve (NOT_DELIVERED past ETA → instant refund)
   - Tier 2: Seller evidence → escalate to manual review
   - Tier 3: Admin resolves (refund full/partial or release to seller)
```

---

## 📊 API Reference (33 Routes)

| Category | Endpoints |
|----------|-----------|
| **Auth** | `[...nextauth]`, `send-otp`, `verify-otp` |
| **Profile** | `GET/PATCH /profile`, `POST /profile/complete` |
| **Listings** | `GET/POST /listings`, `GET/PATCH/DELETE /listings/[id]`, `POST /listings/[id]/images`, `GET/POST /listings/[id]/favorite`, `GET /listings/featured`, `GET /listings/mine` |
| **Categories** | `GET /categories` |
| **Favourites** | `GET /favorites` |
| **Orders** | `GET/POST /orders`, `GET /orders/[id]`, `POST /orders/[id]/confirm` |
| **Payments** | `POST /payments/webhook` (Razorpay) |
| **Shipping** | `POST /shipping/create-shipment`, `GET /shipping/[orderId]`, `GET /shipping/[orderId]/label`, `POST /shipping/webhook` (Shiprocket) |
| **Notifications** | `GET/PATCH /notifications`, `PATCH /notifications/[id]` |
| **Disputes** | `GET/POST /disputes`, `GET /disputes/[id]`, `POST /disputes/[id]/evidence`, `POST /disputes/[id]/resolve` |
| **AI** | `POST /ai/describe` (Gemini) |
| **Admin** | `GET /admin/stats`, `GET/PATCH /admin/users`, `GET/PATCH /admin/listings`, `GET /admin/orders`, `GET /admin/disputes` |

---

## 🎨 Pages (21 Routes)

| Page | Description |
|------|------------|
| `/` | SSR homepage with hero, stats, categories, featured listings |
| `/browse` | Search & filter with FTS, pagination, favourites |
| `/listing/[id]` | Listing detail with gallery, seller info, Buy Now |
| `/seller/[id]` | Seller profile with ratings and listings |
| `/sell` | Create listing with AI auto-generation |
| `/login` | Google OAuth + email magic link |
| `/verify-phone` | Phone OTP verification |
| `/complete-profile` | Profile setup (name, city, UPI) |
| `/checkout` | Payment + address form |
| `/order-confirmation` | Post-payment success |
| `/dashboard/listings` | Seller's listings manager |
| `/dashboard/orders` | Buyer/seller orders with toggle |
| `/dashboard/orders/[id]` | Order detail with tracking + dispute form |
| `/dashboard/favourites` | Saved items |
| `/dashboard/disputes` | Dispute history |
| `/dashboard/profile` | Edit profile |
| `/admin` | KPI dashboard (6 cards + recent orders) |
| `/admin/users` | User table with ban/unban |
| `/admin/listings` | Listing moderation |
| `/admin/orders` | Order lifecycle view |
| `/admin/disputes` | Dispute queue with resolution |

---

## 📜 License

MIT © 2025 SecondSell

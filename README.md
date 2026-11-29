# আখি পোল্ট্রি ফার্ম (Akhi Poultry Farm) — Bengali Poultry News Portal & Facebook Photocard Studio

Production-ready Next.js App Router portal and editorial photocard studio built for **আখি পোল্ট্রি ফার্ম**.

## Stack
- **Framework:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
- **Typography:** `Hind Siliguri` (UI & headlines) and `Noto Sans Bengali` (article body) via `next/font/google`
- **Database & Auth:** PostgreSQL + Prisma ORM (`prisma/schema.prisma`), plus Supabase-compatible SQL DDL (`database/schema.sql`) and JWT HTTP-only cookie authentication (`jose` + `bcryptjs`)
- **Rich Text & Sanitization:** Tiptap editor + server-side `sanitize-html`
- **Photocard PNG Export:** `modern-screenshot` (`domToPng` at `2x` scale) for accurate Bengali conjunct (`যুক্তবর্ণ`) rendering

## Quick Start

1. Copy `.env.example` to `.env` and configure `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL`, and `ADMIN_*` credentials.
2. Push the Prisma schema and seed sample data (4 realistic Bangladeshi poultry articles, today's market rates, admin account, studio settings):
   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```

## Routes
- `/` — Public News Portal (Hero story, Daily Market Rate Ticker & Board, Latest News, Promotional CTA, Category Sections)
- `/news/[slug]` — SEO & OpenGraph article page with source attribution, `Noto Sans Bengali` reading view, original source link, and sticky bottom mobile share bar
- `/category/[slug]` — Category archives (`poultry-news`, `market-rate`, `farmer-story`, `disease-advice`, `govt-initiative`)
- `/search` — News search page
- `/admin/login` — Secure Admin Login
- `/admin` — Admin Article Manager + Facebook Share Helper modal
- `/admin/articles/new` & `/admin/articles/[id]/edit` — Rich Text News Editor
- `/admin/market-rates` — Daily Wholesale Egg & Chicken Market Rate Manager
- `/admin/photocard` — Editorial Photocard Studio (`1080×1080` & `1080×1350`, Pan/Zoom image framing, News & Daily Market Rate templates, 2x PNG download)

## Default Seeded Admin Credentials
- **Email:** `admin@akhipoultry.com` (override via `ADMIN_EMAIL`)
- **Password:** `AkhiPoultry@2026` (override via `ADMIN_PASSWORD`)

## Database Files
- `prisma/schema.prisma` — Prisma ORM schema
- `prisma/seed.ts` — Seed script with 4 sample Bangladeshi poultry news articles and today's sample market rates
- `database/schema.sql` — Standalone PostgreSQL / Supabase SQL schema with indexes, constraints, and Row-Level Security policies

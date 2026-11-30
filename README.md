# আখি পোল্ট্রি ফার্ম (Akhi Poultry Farm) — Bengali Poultry News Portal & Facebook Photocard Studio

Production-ready Next.js 16 (App Router) news portal, daily market rate board, visitor analytics suite, and 2x PNG Facebook Photocard Studio built for **আখি পোল্ট্রি ফার্ম** (`জলমাছমারি, শিবগঞ্জ, চাঁপাই নবাবগঞ্জ, 6340`), live at `https://akhipoultrynews.vercel.app`.

## Architecture & Tech Stack
- **Framework:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
- **Typography:** `Noto Serif Bengali` (Bijoy-style editorial headlines, prose & photocards) + `Hind Siliguri` (UI controls & tabular prices) via `next/font/google`
- **Dark Mode:** Synchronized `<meta name="color-scheme">` + `.dark`/`.light` root class FOUC-prevention script (`src/lib/theme.ts`) supporting both modern browsers and older Android / Facebook in-app WebViews
- **Database:** PostgreSQL (Supabase / Neon) + Prisma ORM (`prisma/schema.prisma`, migrations `0001_init`, `0002_page_visits`, `0003_rls_and_hardening`) with `pg_trgm` GIN search indexes, partial unique constraints, and Supabase Row-Level Security (RLS)
- **Caching:** Tag-based `unstable_cache` (`articles`, `market-rates`, `settings`) invalidated via `revalidateTag(..., { expire: 0 })` and `revalidatePath(...)`
- **Security:**
  - HTTP-only JWT sessions (`jose`) with DB-verified `tokenVersion` revocation and in-panel password change
  - Google OAuth 2.0 + PKCE (`S256`) + JWKS ID token verification restricted to `GOOGLE_ALLOWED_EMAILS` (fail-closed in production)
  - Constant-time login verification (`DUMMY_BCRYPT_HASH` on unknown email) + Upstash Redis (2.5s timeout fallback) / in-memory rate limiting
  - Same-origin CSRF enforcement (`src/lib/csrf.ts`), strict `Content-Security-Policy` & security headers (`next.config.ts`)
  - Streaming 8MB SSRF-hardened external image proxy (`src/lib/ssrf.ts`) + magic-byte upload validation
  - Server-side HTML sanitization (`sanitize-html`), formula-injection-safe CSV export, and strict Zod validation
- **Media Storage:** Cloudinary (signed uploads) or Supabase Storage (`src/lib/storage.ts`)
- **Photocard PNG Export:** `modern-screenshot` (`domToPng` at `2x` scale) supporting News & Wholesale/Retail Market Rate cards (`1080×1080` and `1080×1350`)

## Routes
### Public Portal & Feeds
- `/` — Public News Portal (Featured Hero story, Daily Wholesale & Retail Market Rate Ticker & Board, Latest News, Farm CTA, Category Sections)
- `/news/[slug]` — SEO & OpenGraph article page with source attribution, reading time, JSON-LD, and sticky mobile share bar
- `/category/[slug]` — Paginated category archives (`poultry-news`, `market-rate`, `farmer-story`, `disease-advice`, `govt-initiative`)
- `/search` — News search page (`noindex, follow`)
- `/rss.xml` — UTF-8 RSS 2.0 feed (`dc:creator`, MIME-inferred `<enclosure>`, cached `revalidate = 300`)
- `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest` — Automated SEO & PWA endpoints (`sitemap.ts` cached `revalidate = 300`)
- `/api/health` — Database connectivity & schema readiness check

### Newsroom, Analytics & Admin Studio (`robots: noindex, nofollow`)
- `/admin/login` — Admin sign-in (Email/Password + Google OAuth, supports safe redirects to `/admin` and `/news/[slug]?preview=true`)
- `/admin` — Admin Article Manager (inline publish/draft & featured toggles, delete modal, Facebook Share Helper modal)
- `/admin/articles/new` & `/admin/articles/[id]/edit` — Rich Text News Editor (`Tiptap`)
- `/admin/preview/[slug]` — Authenticated draft preview (served via `/news/[slug]?preview=true` rewrite)
- `/admin/market-rates` — Daily Wholesale & Retail Egg & Chicken Market Rate Manager + history
- `/admin/photocard` — Editorial Photocard Studio (`1080×1080` / `1080×1350`, Wholesale/Retail/Both toggle, Pan/Zoom framing, 2x PNG download)
- `/admin/analytics` — Visitor & Traffic Analytics Dashboard (KPIs, daily/hourly charts, device/source/geo breakdowns, visitor journey timeline, CSV export, and 90+ day log retention cleanup)
- `/admin/settings` — Brand, contact, trust badges, and admin password change

## Environment Variables
Copy `.env.example` to `.env` and configure:
- `DATABASE_URL` — Pooled PostgreSQL URL (PgBouncer / Supabase Transaction Pooler `:6543` / Neon Pooler). Automatically normalized with `pgbouncer=true`, `connection_limit=3`, and `pool_timeout=20` in serverless environments.
- `DIRECT_URL` — Direct PostgreSQL URL (`:5432`, required for Prisma migrations)
- `AUTH_SECRET` — Random 32+ character secret (`openssl rand -base64 32`) used for admin session JWTs and analytics IP HMAC hashing
- `NEXT_PUBLIC_SITE_URL` — Canonical public URL (`https://akhipoultrynews.vercel.app`)
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_ALLOWED_EMAILS` — Google OAuth credentials and comma-separated allowlist (**required** in production when Google OAuth is enabled). Configure the authorized redirect URI in Google Cloud Console as:
  `https://akhipoultrynews.vercel.app/api/auth/google/callback`
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` — Required when running `npm run db:seed` in production
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (or `CLOUDINARY_URL`), `CLOUDINARY_FOLDER` — Image upload provider (Option A)
- `SUPABASE_URL` (or `NEXT_PUBLIC_SUPABASE_URL`), `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` — Fallback storage (Option B; bucket `news-images` is auto-created if missing)
- Local development automatically falls back to `public/uploads/` when cloud storage variables are unset (disabled on serverless deployments like Vercel)
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` — Distributed rate limiting across serverless instances
- `CRON_SECRET` — Optional Bearer secret for `GET /api/cron/cleanup-analytics` (automated 90-day `page_visits` retention pruning)

## Local Development & Verification
```bash
npm ci
npm run db:generate
npm run db:migrate   # or: npm run db:push
npm run db:seed
npm run dev
```

Run checks locally:
```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
```

## Production Deployment Steps (`https://akhipoultrynews.vercel.app`)
1. **Database (Supabase / Neon):**
   - Provision PostgreSQL and set `DATABASE_URL` (pooled `:6543`) and `DIRECT_URL` (direct `:5432`) in Vercel Production Environment Variables.
   - `scripts/vercel-db-init.ts` runs `prisma migrate deploy` automatically ONLY when `VERCEL_ENV === "production"` (Preview deployments will never mutate the production database), and fails the build loudly if migrations fail.
   - Migration `0003_rls_and_hardening` enables Row-Level Security (RLS) on all tables (`admin_users`, `articles`, `market_rates`, `studio_settings`, `page_visits`), enforces default-deny on `admin_users` & `page_visits`, and grants public read-only PostgREST policies strictly for published articles, active market rates, and studio settings.
   - For manual schema sync or first-time Supabase setup, `database/schema.sql` matches `prisma/schema.prisma` 1:1.
2. **Auth, OAuth & Secrets:**
   - Set `AUTH_SECRET` (`openssl rand -base64 32`) and `NEXT_PUBLIC_SITE_URL="https://akhipoultrynews.vercel.app"`.
   - In Google Cloud Console -> OAuth 2.0 Client ID -> Authorized redirect URIs, add:
     `https://akhipoultrynews.vercel.app/api/auth/google/callback`
   - Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_ALLOWED_EMAILS` in Vercel.
3. **Media Storage & Rate Limiting:**
   - Set `CLOUDINARY_*` (or `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`).
   - Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` for distributed rate limiting.
4. **Visitor Analytics Retention:**
   - Admins can purge `page_visits` older than 90 days directly from `/admin/analytics` (`DELETE /api/analytics?olderThanDays=90`).
   - Optionally set `CRON_SECRET` in Vercel and configure a Vercel Cron job calling `GET /api/cron/cleanup-analytics` with header `Authorization: Bearer <CRON_SECRET>` to prune 90+ day old logs automatically.
5. **Post-Deploy Smoke Check:**
   - Verify `GET https://akhipoultrynews.vercel.app/api/health` returns `200 { "status": "ok", "db": "connected", "schema": "ready" }`.
   - Verify `/rss.xml`, `/sitemap.xml`, `/robots.txt`, and `/admin/login`.

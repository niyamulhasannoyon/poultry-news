# আখি পোল্ট্রি ফার্ম (Akhi Poultry Farm) — Bengali Poultry News Portal & Facebook Photocard Studio

Production-hardened Next.js 16 (App Router) news portal, daily market rate board, and 2x PNG Facebook Photocard Studio built for **আখি পোল্ট্রি ফার্ম** (`জলমাছমারি, শিবগঞ্জ, চাঁপাই নবাবগঞ্জ, 6340`).

## Architecture & Tech Stack
- **Framework:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
- **Typography:** `Noto Serif Bengali` (Bijoy-style editorial headlines, prose & photocards) + `Hind Siliguri` (UI controls & tabular prices) via `next/font/google`
- **Database:** PostgreSQL (Supabase / Neon) + Prisma ORM (`prisma/schema.prisma`, `prisma/migrations/0001_init/migration.sql`) with `pg_trgm` GIN search indexes and partial unique constraints
- **Caching:** Tag-based `unstable_cache` (`articles`, `market-rates`, `settings`) invalidated via `revalidateTag(..., { expire: 0 })` and `revalidatePath(...)`
- **Security:**
  - HTTP-only JWT sessions (`jose`) with DB-verified `tokenVersion` revocation and in-panel password change
  - Constant-time login verification (`DUMMY_BCRYPT_HASH` on unknown email) + Upstash Redis / in-memory rate limiting
  - Same-origin CSRF enforcement (`src/lib/csrf.ts`), strict `Content-Security-Policy` & security headers (`next.config.ts`)
  - Streaming 8MB SSRF-hardened external image proxy (`src/lib/ssrf.ts`) + magic-byte upload validation
  - Server-side HTML sanitization (`sanitize-html`) + strict Zod validation & slug sanitization
- **Media Storage:** Cloudinary (signed uploads) or Supabase Storage (`src/lib/storage.ts`)
- **Photocard PNG Export:** `modern-screenshot` (`domToPng` at `2x` scale) supporting News & Wholesale/Retail Market Rate cards (`1080×1080` and `1080×1350`)

## Routes
### Public Portal & Feeds
- `/` — Public News Portal (Featured Hero story, Daily Wholesale & Retail Market Rate Ticker & Board, Latest News, Farm CTA, Category Sections)
- `/news/[slug]` — SEO & OpenGraph article page with source attribution, reading time, JSON-LD, and sticky mobile share bar
- `/category/[slug]` — Paginated category archives (`poultry-news`, `market-rate`, `farmer-story`, `disease-advice`, `govt-initiative`)
- `/search` — News search page (`noindex, follow`)
- `/rss.xml` — UTF-8 RSS 2.0 feed of the latest 30 published articles
- `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest` — Automated SEO & PWA endpoints
- `/api/health` — Database connectivity health check

### Newsroom & Admin Studio
- `/admin/login` — Admin sign-in (supports safe redirects to `/admin` and `/news/[slug]?preview=true`)
- `/admin` — Admin Article Manager (inline publish/draft & featured toggles, delete modal, Facebook Share Helper modal)
- `/admin/articles/new` & `/admin/articles/[id]/edit` — Rich Text News Editor (`Tiptap`)
- `/admin/preview/[slug]` — Authenticated draft preview (served via `/news/[slug]?preview=true` rewrite)
- `/admin/market-rates` — Daily Wholesale & Retail Egg & Chicken Market Rate Manager + history
- `/admin/photocard` — Editorial Photocard Studio (`1080×1080` / `1080×1350`, Wholesale/Retail/Both toggle, Pan/Zoom framing, 2x PNG download)
- `/admin/settings` — Brand, contact, trust badges, and admin password change

## Environment Variables
Copy `.env.example` to `.env` and configure:
- `DATABASE_URL` — Pooled PostgreSQL URL (PgBouncer / Supabase Transaction Pooler / Neon Pooler)
- `DIRECT_URL` — Direct PostgreSQL URL (required for Prisma migrations)
- `AUTH_SECRET` — Random 32+ character secret (`openssl rand -base64 32`)
- `NEXT_PUBLIC_SITE_URL` — Canonical public URL (e.g. `https://akhipoultry.com`)
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` — Required when running `npm run db:seed` in production
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER` — Image upload provider (Option A)
- `SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` — Fallback storage (Option B)
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` — Distributed rate limiting across serverless instances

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

## Production Deployment Checklist (Vercel + Supabase/Neon + Cloudinary + Upstash)
1. **Database (Supabase / Neon):**
   - Provision PostgreSQL, set `DATABASE_URL` (pooled) and `DIRECT_URL` (direct) in Vercel.
   - Run `npm run db:migrate` (applies `prisma/migrations/0001_init/migration.sql` including `pg_trgm` GIN indexes and partial unique constraints) and run `NODE_ENV=production npm run db:seed` once with strong `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
   - If using Supabase Data API, also apply the RLS policies in `database/schema.sql`.
2. **Auth & Security:**
   - Set `AUTH_SECRET` (`openssl rand -base64 32`) and `NEXT_PUBLIC_SITE_URL` in Vercel Production env vars.
3. **Storage & Rate Limiting:**
   - Configure `CLOUDINARY_*` (or `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`) for image uploads.
   - Configure `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` for distributed login/upload/proxy rate limiting.
4. **Post-Deploy Smoke Check:**
   - Verify `GET /api/health` returns `200 { "status": "ok", "db": "connected" }`.
   - Verify `/rss.xml`, `/sitemap.xml`, `/robots.txt`, and `/admin/login`.

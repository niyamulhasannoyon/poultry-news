-- Akhi Poultry Farm (আখি পোল্ট্রি ফার্ম)
-- Baseline Production Migration (PostgreSQL + pg_trgm + Partial Unique Indexes)

CREATE EXTENSION IF NOT EXISTS pg_trgm;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ArticleCategory') THEN
    CREATE TYPE "ArticleCategory" AS ENUM (
      'POULTRY_NEWS',
      'MARKET_RATE',
      'FARMER_STORY',
      'DISEASE_ADVICE',
      'GOVT_INITIATIVE'
    );
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "admin_users" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "password_hash" TEXT NOT NULL,
  "role" TEXT NOT NULL DEFAULT 'ADMIN',
  "token_version" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "admin_users_email_key" ON "admin_users"("email");

CREATE TABLE IF NOT EXISTS "articles" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "photocard_line_1" TEXT,
  "photocard_line_2" TEXT,
  "photocard_subtitle" TEXT,
  "slug" TEXT NOT NULL,
  "excerpt" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "category" "ArticleCategory" NOT NULL DEFAULT 'POULTRY_NEWS',
  "source_name" TEXT NOT NULL,
  "source_url" TEXT,
  "featured_image" TEXT NOT NULL,
  "image_caption" TEXT,
  "published" BOOLEAN NOT NULL DEFAULT false,
  "featured" BOOLEAN NOT NULL DEFAULT false,
  "reading_time_minutes" INTEGER NOT NULL DEFAULT 2,
  "published_at" TIMESTAMPTZ(6),
  "author_id" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "articles_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "articles_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "articles_slug_key" ON "articles"("slug");
CREATE INDEX IF NOT EXISTS "articles_published_published_at_idx" ON "articles"("published", "published_at" DESC);
CREATE INDEX IF NOT EXISTS "articles_category_published_published_at_idx" ON "articles"("category", "published", "published_at" DESC);
CREATE INDEX IF NOT EXISTS "articles_featured_published_idx" ON "articles"("featured", "published");
CREATE INDEX IF NOT EXISTS "articles_author_id_idx" ON "articles"("author_id");

-- Trigram GIN indexes to accelerate Bengali/English ILIKE search
CREATE INDEX IF NOT EXISTS "articles_title_trgm_idx" ON "articles" USING GIN ("title" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "articles_excerpt_trgm_idx" ON "articles" USING GIN ("excerpt" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "articles_source_name_trgm_idx" ON "articles" USING GIN ("source_name" gin_trgm_ops);

-- Enforce at most one featured published article at the database level
CREATE UNIQUE INDEX IF NOT EXISTS "articles_single_featured_idx"
  ON "articles"("featured")
  WHERE "featured" = true AND "published" = true;

CREATE TABLE IF NOT EXISTS "market_rates" (
  "id" TEXT NOT NULL,
  "rate_date" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "date_label_bn" TEXT NOT NULL,
  "red_egg_price" TEXT NOT NULL,
  "red_egg_retail_price" TEXT NOT NULL DEFAULT '১২.৫০',
  "white_egg_price" TEXT NOT NULL,
  "white_egg_retail_price" TEXT NOT NULL DEFAULT '১২.০০',
  "egg_unit" TEXT NOT NULL DEFAULT 'টাকা / পিস',
  "broiler_price" TEXT NOT NULL,
  "broiler_retail_price" TEXT NOT NULL DEFAULT '১৯৫ - ২০০',
  "sonali_price" TEXT NOT NULL,
  "sonali_retail_price" TEXT NOT NULL DEFAULT '৩২০ - ৩৩৫',
  "cock_price" TEXT NOT NULL,
  "cock_retail_price" TEXT NOT NULL DEFAULT '২৮৫ - ৩০০',
  "chicken_unit" TEXT NOT NULL DEFAULT 'টাকা / কেজি',
  "market_location" TEXT NOT NULL DEFAULT 'ঢাকা ও সারাদেশের বাজার গড়',
  "note" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "market_rates_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "market_rates_is_active_rate_date_idx" ON "market_rates"("is_active", "rate_date" DESC);

-- Enforce at most one active market rate row at the database level
CREATE UNIQUE INDEX IF NOT EXISTS "market_rates_single_active_idx"
  ON "market_rates"("is_active")
  WHERE "is_active" = true;

CREATE TABLE IF NOT EXISTS "studio_settings" (
  "id" TEXT NOT NULL DEFAULT 'default',
  "brand_name" TEXT NOT NULL DEFAULT 'আখি পোল্ট্রি ফার্ম',
  "brand_tagline" TEXT NOT NULL DEFAULT 'পোল্ট্রি সংবাদ ও দৈনিক বাজারদর',
  "badge1_text" TEXT NOT NULL DEFAULT 'বিশ্বস্ত তথ্য',
  "badge2_text" TEXT NOT NULL DEFAULT 'সঠিক বিশ্লেষণ',
  "badge3_text" TEXT NOT NULL DEFAULT 'খামারির সাফল্য',
  "default_pill_text" TEXT NOT NULL DEFAULT 'বিস্তারিত কমেন্টে',
  "promo_title" TEXT NOT NULL DEFAULT 'আখি পোল্ট্রি ফার্ম — মানসম্মত বাচ্চা, ফিড ও খামারি সেবা',
  "promo_description" TEXT NOT NULL DEFAULT 'একদিনের সুস্থ ব্রয়লার ও সোনালী বাচ্চা, বিশ্বস্ত ফিড পরামর্শ এবং দৈনিক পাইকারি ডিম ও মুরগি সরবরাহে আখি পোল্ট্রি ফার্ম আপনার নির্ভরযোগ্য সহযোগী।',
  "contact_phone" TEXT NOT NULL DEFAULT '+8801733919156',
  "contact_whatsapp" TEXT NOT NULL DEFAULT '8801733919156',
  "contact_location" TEXT NOT NULL DEFAULT 'জলমাছমারি, শিবগঞ্জ, চাঁপাই নবাবগঞ্জ, 6340',
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "studio_settings_pkey" PRIMARY KEY ("id")
);

-- Akhi Poultry Farm (আখি পোল্ট্রি ফার্ম)
-- Idempotent RLS & Production Hardening Migration

-- Ensure pg_trgm extension, trigram search indexes, and partial unique constraints exist
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS "articles_title_trgm_idx"
  ON "public"."articles" USING GIN ("title" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "articles_excerpt_trgm_idx"
  ON "public"."articles" USING GIN ("excerpt" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "articles_source_name_trgm_idx"
  ON "public"."articles" USING GIN ("source_name" gin_trgm_ops);

CREATE UNIQUE INDEX IF NOT EXISTS "articles_single_featured_idx"
  ON "public"."articles"("featured")
  WHERE "featured" = true AND "published" = true;

CREATE UNIQUE INDEX IF NOT EXISTS "market_rates_single_active_idx"
  ON "public"."market_rates"("is_active")
  WHERE "is_active" = true;

-- Enable Row-Level Security on ALL application tables
ALTER TABLE "public"."admin_users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."articles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."market_rates" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."studio_settings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."page_visits" ENABLE ROW LEVEL SECURITY;

-- Enforce zero public/PostgREST policies on sensitive tables (default deny for anon/authenticated)
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('admin_users', 'page_visits')
  LOOP
    EXECUTE format(
      'DROP POLICY IF EXISTS %I ON %I.%I',
      pol.policyname,
      pol.schemaname,
      pol.tablename
    );
  END LOOP;
END $$;

-- Create public read-only policies for Supabase PostgREST roles when present
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    DROP POLICY IF EXISTS "Public read published articles" ON "public"."articles";
    CREATE POLICY "Public read published articles"
      ON "public"."articles"
      FOR SELECT
      TO anon, authenticated
      USING (published = true);

    DROP POLICY IF EXISTS "Public read active market rates" ON "public"."market_rates";
    CREATE POLICY "Public read active market rates"
      ON "public"."market_rates"
      FOR SELECT
      TO anon, authenticated
      USING (is_active = true);

    DROP POLICY IF EXISTS "Public read studio settings" ON "public"."studio_settings";
    CREATE POLICY "Public read studio settings"
      ON "public"."studio_settings"
      FOR SELECT
      TO anon, authenticated
      USING (true);
  END IF;
END $$;

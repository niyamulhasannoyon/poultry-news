-- Visitor analytics table for Akhi Poultry Farm Admin Panel
CREATE TABLE IF NOT EXISTS "page_visits" (
  "id" TEXT NOT NULL,
  "visitor_id" TEXT NOT NULL,
  "session_id" TEXT NOT NULL,
  "path" TEXT NOT NULL,
  "page_title" TEXT,
  "article_slug" TEXT,
  "referrer_url" TEXT,
  "referrer_source" TEXT NOT NULL DEFAULT 'Direct',
  "utm_source" TEXT,
  "utm_medium" TEXT,
  "utm_campaign" TEXT,
  "device_type" TEXT NOT NULL DEFAULT 'desktop',
  "browser" TEXT NOT NULL DEFAULT 'Unknown',
  "os" TEXT NOT NULL DEFAULT 'Unknown',
  "country" TEXT,
  "region" TEXT,
  "city" TEXT,
  "masked_ip" TEXT,
  "ip_hash" TEXT,
  "screen_size" TEXT,
  "viewport_size" TEXT,
  "language" TEXT,
  "timezone" TEXT,
  "visited_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "page_visits_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "page_visits_visited_at_idx" ON "page_visits"("visited_at" DESC);
CREATE INDEX IF NOT EXISTS "page_visits_visitor_id_visited_at_idx" ON "page_visits"("visitor_id", "visited_at" DESC);
CREATE INDEX IF NOT EXISTS "page_visits_path_visited_at_idx" ON "page_visits"("path", "visited_at" DESC);
CREATE INDEX IF NOT EXISTS "page_visits_article_slug_visited_at_idx" ON "page_visits"("article_slug", "visited_at" DESC);
CREATE INDEX IF NOT EXISTS "page_visits_device_type_visited_at_idx" ON "page_visits"("device_type", "visited_at" DESC);
CREATE INDEX IF NOT EXISTS "page_visits_referrer_source_visited_at_idx" ON "page_visits"("referrer_source", "visited_at" DESC);

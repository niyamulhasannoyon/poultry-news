-- Akhi Poultry Farm (আখি পোল্ট্রি ফার্ম)
-- Add real visitor engagement metrics (active reading duration & scroll depth)

ALTER TABLE "page_visits"
  ADD COLUMN IF NOT EXISTS "duration_seconds" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "max_scroll_pct" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS "page_visits_session_id_visited_at_idx"
  ON "page_visits"("session_id", "visited_at" DESC);

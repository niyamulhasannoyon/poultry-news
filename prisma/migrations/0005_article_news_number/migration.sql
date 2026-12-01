-- Akhi Poultry Farm (আখি পোল্ট্রি ফার্ম)
-- Idempotent migration for sequential 6-digit numeric article IDs (news_number)
-- Existing articles retain news_number = NULL so their legacy /news/<slug> URLs remain untouched.

CREATE SEQUENCE IF NOT EXISTS "article_news_number_seq"
  START WITH 100001
  INCREMENT BY 1;

ALTER TABLE "articles"
  ADD COLUMN IF NOT EXISTS "news_number" INTEGER;

CREATE UNIQUE INDEX IF NOT EXISTS "articles_news_number_key"
  ON "articles"("news_number");

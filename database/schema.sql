-- Akhi Poultry Farm (আখি পোল্ট্রি ফার্ম)
-- PostgreSQL & Supabase-compatible SQL Schema
-- Follows Postgres best practices: timestamptz, explicit indexes, trigram search, RLS policies.

create extension if not exists pg_trgm;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'ArticleCategory') then
    create type "ArticleCategory" as enum (
      'POULTRY_NEWS',
      'MARKET_RATE',
      'FARMER_STORY',
      'DISEASE_ADVICE',
      'GOVT_INITIATIVE'
    );
  end if;
end $$;

create table if not exists public.admin_users (
  id text primary key,
  email text not null unique,
  name text not null,
  password_hash text not null,
  role text not null default 'ADMIN',
  token_version integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create sequence if not exists public.article_news_number_seq
  start with 100001
  increment by 1;

create table if not exists public.articles (
  id text primary key,
  title text not null,
  photocard_line_1 text,
  photocard_line_2 text,
  photocard_subtitle text,
  slug text not null unique,
  news_number integer,
  excerpt text not null,
  content text not null,
  category "ArticleCategory" not null default 'POULTRY_NEWS',
  source_name text not null,
  source_url text,
  featured_image text not null,
  image_caption text,
  published boolean not null default false,
  featured boolean not null default false,
  reading_time_minutes integer not null default 2 check (reading_time_minutes > 0),
  published_at timestamptz,
  author_id text references public.admin_users(id) on delete set null on update cascade,
  created_at timestamptz(6) not null default now(),
  updated_at timestamptz(6) not null default now()
);

create unique index if not exists articles_news_number_key
  on public.articles (news_number);

create index if not exists articles_published_published_at_idx
  on public.articles (published, published_at desc);

create index if not exists articles_category_published_published_at_idx
  on public.articles (category, published, published_at desc);

create index if not exists articles_featured_published_idx
  on public.articles (featured, published);

create index if not exists articles_author_id_idx
  on public.articles (author_id);

create index if not exists articles_title_trgm_idx
  on public.articles using gin (title gin_trgm_ops);

create index if not exists articles_excerpt_trgm_idx
  on public.articles using gin (excerpt gin_trgm_ops);

create index if not exists articles_source_name_trgm_idx
  on public.articles using gin (source_name gin_trgm_ops);

create unique index if not exists articles_single_featured_idx
  on public.articles (featured)
  where featured = true and published = true;

create table if not exists public.market_rates (
  id text primary key,
  rate_date timestamptz not null default now(),
  date_label_bn text not null,
  red_egg_price text not null,
  red_egg_retail_price text not null default '১২.৫০',
  white_egg_price text not null,
  white_egg_retail_price text not null default '১২.০০',
  egg_unit text not null default 'টাকা / পিস',
  broiler_price text not null,
  broiler_retail_price text not null default '১৯৫ - ২০০',
  sonali_price text not null,
  sonali_retail_price text not null default '৩২০ - ৩৩৫',
  cock_price text not null,
  cock_retail_price text not null default '২৮৫ - ৩০০',
  chicken_unit text not null default 'টাকা / কেজি',
  market_location text not null default 'ঢাকা ও সারাদেশের বাজার গড়',
  note text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists market_rates_is_active_rate_date_idx
  on public.market_rates (is_active, rate_date desc);

create unique index if not exists market_rates_single_active_idx
  on public.market_rates (is_active)
  where is_active = true;

create table if not exists public.studio_settings (
  id text primary key default 'default',
  brand_name text not null default 'আখি পোল্ট্রি ফার্ম',
  brand_tagline text not null default 'পোল্ট্রি সংবাদ ও দৈনিক বাজারদর',
  badge1_text text not null default 'বিশ্বস্ত তথ্য',
  badge2_text text not null default 'সঠিক বিশ্লেষণ',
  badge3_text text not null default 'খামারির সাফল্য',
  default_pill_text text not null default 'বিস্তারিত কমেন্টে',
  promo_title text not null default 'আখি পোল্ট্রি ফার্ম — মানসম্মত বাচ্চা, ফিড ও খামারি সেবা',
  promo_description text not null default 'একদিনের সুস্থ ব্রয়লার ও সোনালী বাচ্চা, বিশ্বস্ত ফিড পরামর্শ এবং দৈনিক পাইকারি ডিম ও মুরগি সরবরাহে আখি পোল্ট্রি ফার্ম আপনার নির্ভরযোগ্য সহযোগী।',
  contact_phone text not null default '+8801733919156',
  contact_whatsapp text not null default '8801733919156',
  contact_location text not null default 'জলমাছমারি, শিবগঞ্জ, চাঁপাই নবাবগঞ্জ, 6340',
  updated_at timestamptz not null default now()
);

create table if not exists public.page_visits (
  id text primary key,
  visitor_id text not null,
  session_id text not null,
  path text not null,
  page_title text,
  article_slug text,
  referrer_url text,
  referrer_source text not null default 'Direct',
  utm_source text,
  utm_medium text,
  utm_campaign text,
  device_type text not null default 'desktop',
  browser text not null default 'Unknown',
  os text not null default 'Unknown',
  country text,
  region text,
  city text,
  masked_ip text,
  ip_hash text,
  screen_size text,
  viewport_size text,
  language text,
  timezone text,
  duration_seconds integer not null default 0,
  max_scroll_pct integer not null default 0,
  visited_at timestamptz not null default now()
);

create index if not exists page_visits_visited_at_idx
  on public.page_visits (visited_at desc);

create index if not exists page_visits_visitor_id_visited_at_idx
  on public.page_visits (visitor_id, visited_at desc);

create index if not exists page_visits_session_id_visited_at_idx
  on public.page_visits (session_id, visited_at desc);

create index if not exists page_visits_path_visited_at_idx
  on public.page_visits (path, visited_at desc);

create index if not exists page_visits_article_slug_visited_at_idx
  on public.page_visits (article_slug, visited_at desc);

create index if not exists page_visits_device_type_visited_at_idx
  on public.page_visits (device_type, visited_at desc);

create index if not exists page_visits_referrer_source_visited_at_idx
  on public.page_visits (referrer_source, visited_at desc);

-- Supabase RLS setup (safe for Supabase Postgres & standard PostgreSQL deployments)
alter table public.admin_users enable row level security;
alter table public.articles enable row level security;
alter table public.market_rates enable row level security;
alter table public.studio_settings enable row level security;
alter table public.page_visits enable row level security;

-- Ensure admin_users and page_visits have zero anon/authenticated policies (default deny)
do $$
declare
  pol record;
begin
  for pol in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('admin_users', 'page_visits')
  loop
    execute format(
      'drop policy if exists %I on %I.%I',
      pol.policyname,
      pol.schemaname,
      pol.tablename
    );
  end loop;
end $$;

-- Public read policies for published articles, active market rates, and brand settings
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon')
     and exists (select 1 from pg_roles where rolname = 'authenticated') then
    drop policy if exists "Public read published articles" on public.articles;
    create policy "Public read published articles"
      on public.articles for select
      to anon, authenticated
      using (published = true);

    drop policy if exists "Public read active market rates" on public.market_rates;
    create policy "Public read active market rates"
      on public.market_rates for select
      to anon, authenticated
      using (is_active = true);

    drop policy if exists "Public read studio settings" on public.studio_settings;
    create policy "Public read studio settings"
      on public.studio_settings for select
      to anon, authenticated
      using (true);
  end if;
end $$;

-- Supabase Storage bucket for news & photocard images
do $$
begin
  if exists (
    select 1
    from information_schema.tables
    where table_schema = 'storage'
      and table_name = 'buckets'
  ) then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values (
      'news-images',
      'news-images',
      true,
      5242880,
      array['image/jpeg', 'image/png', 'image/webp']
    )
    on conflict (id) do update
    set
      public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
  end if;

  if exists (
    select 1
    from information_schema.tables
    where table_schema = 'storage'
      and table_name = 'objects'
  ) and exists (select 1 from pg_roles where rolname = 'anon')
    and exists (select 1 from pg_roles where rolname = 'authenticated') then
    drop policy if exists "Public read news-images" on storage.objects;
    create policy "Public read news-images"
      on storage.objects for select
      to anon, authenticated
      using (bucket_id = 'news-images');
  end if;
end $$;

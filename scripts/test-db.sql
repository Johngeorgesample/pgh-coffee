-- Minimal local Supabase / Postgres fixture for testing migrations before prod.
--
-- Mirrors the Supabase role model (anon, authenticated, service_role + default
-- public-schema grants gated by RLS), the `auth` schema stubs (`auth.users`,
-- `auth.uid()`, `auth.role()`), and the live baseline `public` tables and
-- merged migrations.
--
-- Typical usage (via scripts/test-migration.sh):
--   scripts/test-migration.sh migrations/my-change.sql
--
-- Simulating a signed-in user in assertions:
--   BEGIN;
--   SET LOCAL request.jwt.claim.sub = '<user-uuid>';
--   SET LOCAL ROLE authenticated;
--   ...
--   ROLLBACK;

-- ---------------------------------------------------------------------------
-- Roles & schemas
-- ---------------------------------------------------------------------------

DO $$ BEGIN
  CREATE ROLE anon NOLOGIN;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE ROLE authenticated NOLOGIN;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE ROLE service_role NOLOGIN BYPASSRLS;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE SCHEMA IF NOT EXISTS auth;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;

-- Match Supabase's default privileges: tables created in `public` are
-- accessible to anon/authenticated at the GRANT layer and locked down by RLS.
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Supabase `auth` stubs
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS auth.users (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email              text,
  raw_user_meta_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at         timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION auth.uid()
RETURNS uuid
LANGUAGE sql STABLE
AS $$
  SELECT coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'
  )::uuid
$$;

CREATE OR REPLACE FUNCTION auth.role()
RETURNS text
LANGUAGE sql STABLE
AS $$
  SELECT coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role'
  )
$$;

GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION auth.role() TO anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Core `public` tables
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS companies (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name              text NOT NULL,
  slug              text UNIQUE NOT NULL,
  description       text,
  website           text,
  instagram_handle  text,
  logo              text,
  is_verified       boolean NOT NULL DEFAULT false,
  verified_at       timestamptz,
  verified_claim_id uuid
);
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "Public read companies" ON companies FOR SELECT TO public USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS roaster (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name              text NOT NULL,
  slug              text UNIQUE NOT NULL,
  company_id        uuid REFERENCES companies(id),
  website           text,
  instagram         text,
  description       text,
  logo              text,
  logo_dark_bg      boolean NOT NULL DEFAULT false,
  is_local          boolean NOT NULL DEFAULT true,
  is_verified       boolean NOT NULL DEFAULT false,
  verified_at       timestamptz,
  verified_claim_id uuid
);
ALTER TABLE roaster ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "Public read roaster" ON roaster FOR SELECT TO public USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS shops (
  uuid               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name               text NOT NULL,
  neighborhood       text NOT NULL,
  address            text NOT NULL,
  website            text,
  latitude           double precision,
  longitude          double precision,
  description        text,
  photo              text,
  photos             jsonb NOT NULL DEFAULT '[]'::jsonb,
  amenities          text[] NOT NULL DEFAULT '{}'::text[],
  company_id         uuid REFERENCES companies(id),
  roaster_id         uuid REFERENCES roaster(id),
  roaster            text,
  is_verified        boolean NOT NULL DEFAULT false,
  verified_at        timestamptz,
  verified_claim_id  uuid,
  permanently_closed boolean NOT NULL DEFAULT false
);
ALTER TABLE shops ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "Public read shops" ON shops FOR SELECT TO public USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS events (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title       text NOT NULL,
  description text,
  post_date   date,
  event_date  date,
  start_time  time,
  end_time    time,
  type        text,
  url         text,
  shop_id     uuid REFERENCES shops(uuid),
  roaster_id  uuid REFERENCES roaster(id),
  is_hidden   boolean NOT NULL DEFAULT false,
  image_url   text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "Public read events" ON events FOR SELECT TO public USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Anon insert events" ON events FOR INSERT TO anon WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS updates (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title       text NOT NULL,
  description text,
  post_date   date,
  event_date  date,
  type        text,
  url         text,
  shop_id     uuid REFERENCES shops(uuid),
  roaster_id  uuid REFERENCES roaster(id),
  tags        text[] NOT NULL DEFAULT '{}'::text[],
  image_url   text
);
ALTER TABLE updates ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "Public read updates" ON updates FOR SELECT TO public USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Anon insert updates" ON updates FOR INSERT TO anon WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS shop_reports (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id          uuid REFERENCES shops(uuid),
  report_type      text NOT NULL DEFAULT 'other'
                     CHECK (report_type IN ('hours','closed','website','other')),
  details          text,
  reported_website text,
  created_at       timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE shop_reports ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "Public insert shop_reports" ON shop_reports FOR INSERT TO public WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS amenity_reports (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id    uuid REFERENCES shops(uuid),
  amenities  text[] NOT NULL DEFAULT '{}'::text[],
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE amenity_reports ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "Public insert amenity_reports" ON amenity_reports FOR INSERT TO public WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS moderation (
  uuid         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name         text NOT NULL,
  address      text NOT NULL,
  neighborhood text,
  website      text,
  latitude     double precision,
  longitude    double precision,
  inserted_at  timetz DEFAULT now()
);
ALTER TABLE moderation ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "Public insert moderation" ON moderation FOR INSERT TO public WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS curated_lists (
  id          text PRIMARY KEY,
  title       text NOT NULL,
  description text,
  header      text,
  featured    boolean NOT NULL DEFAULT false,
  created_by  text
);
ALTER TABLE curated_lists ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "Public read curated_lists" ON curated_lists FOR SELECT TO public USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS curated_list_shops (
  list_id text NOT NULL REFERENCES curated_lists(id) ON DELETE CASCADE,
  shop_id uuid NOT NULL REFERENCES shops(uuid) ON DELETE CASCADE,
  PRIMARY KEY (list_id, shop_id)
);
ALTER TABLE curated_list_shops ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "Public read curated_list_shops" ON curated_list_shops FOR SELECT TO public USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE OR REPLACE VIEW curated_lists_with_shops AS
  SELECT
    cl.id,
    cl.title,
    cl.description,
    cl.header,
    cl.featured,
    cl.created_by,
    coalesce(json_agg(s.*) FILTER (WHERE s.uuid IS NOT NULL), '[]'::json) AS shops
  FROM curated_lists cl
  LEFT JOIN curated_list_shops cls ON cls.list_id = cl.id
  LEFT JOIN shops s ON s.uuid = cls.shop_id
  GROUP BY cl.id;
GRANT SELECT ON curated_lists_with_shops TO anon, authenticated;

CREATE TABLE IF NOT EXISTS user_favorites (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shop_id    uuid NOT NULL REFERENCES shops(uuid) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, shop_id)
);
ALTER TABLE user_favorites ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "Users manage own favorites" ON user_favorites
    FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ---------------------------------------------------------------------------
-- Already-applied migration tables (claims, hours, visits, profiles, journal)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS claims (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id        uuid REFERENCES shops(uuid) ON DELETE CASCADE,
  company_id     uuid REFERENCES companies(id) ON DELETE CASCADE,
  roaster_id     uuid REFERENCES roaster(id) ON DELETE CASCADE,
  contact_name   text NOT NULL,
  role           text,
  business_email text NOT NULL,
  phone          text,
  social_media   text,
  message        text,
  status         text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT claims_one_target CHECK (num_nonnulls(shop_id, company_id, roaster_id) = 1)
);
ALTER TABLE claims ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "Anyone can submit a claim" ON claims FOR INSERT TO anon, authenticated WITH CHECK (status = 'pending');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE companies ADD CONSTRAINT companies_verified_claim_id_fkey
    FOREIGN KEY (verified_claim_id) REFERENCES claims(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE roaster ADD CONSTRAINT roaster_verified_claim_id_fkey
    FOREIGN KEY (verified_claim_id) REFERENCES claims(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE shops ADD CONSTRAINT shops_verified_claim_id_fkey
    FOREIGN KEY (verified_claim_id) REFERENCES claims(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS shop_hours (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_uuid      uuid NOT NULL REFERENCES shops(uuid) ON DELETE CASCADE,
  day_of_week    smallint NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  opens_at       time NOT NULL,
  closes_at      time NOT NULL,
  spans_midnight boolean NOT NULL DEFAULT false,
  UNIQUE (shop_uuid, day_of_week, opens_at)
);
ALTER TABLE shop_hours ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "Enable read access for all users" ON shop_hours FOR SELECT TO public USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS shop_hours_meta (
  shop_uuid        uuid PRIMARY KEY REFERENCES shops(uuid) ON DELETE CASCADE,
  source           text NOT NULL DEFAULT 'google_places'
                     CHECK (source IN ('google_places','manual','shop_submitted')),
  status           text NOT NULL
                     CHECK (status IN ('ok','no_hours','not_found','low_confidence','not_operational','error')),
  google_place_id  text,
  match_distance_m double precision,
  fetched_at       timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE shop_hours_meta ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE VIEW shop_hours_updated AS
  SELECT shop_uuid, fetched_at AS updated_at FROM shop_hours_meta
  WHERE status IN ('ok', 'no_hours');
GRANT SELECT ON shop_hours_updated TO anon, authenticated;

CREATE TABLE IF NOT EXISTS user_visits (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shop_id    uuid NOT NULL REFERENCES shops(uuid) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, shop_id)
);
ALTER TABLE user_visits ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "Users read own visits"   ON user_visits FOR SELECT TO authenticated USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Users insert own visits" ON user_visits FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Users delete own visits" ON user_visits FOR DELETE TO authenticated USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS profiles (
  user_id      uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  avatar_url   text,
  is_public    boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "Public or own profiles readable" ON profiles
    FOR SELECT TO anon, authenticated USING (is_public = true OR auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Users update own profile" ON profiles
    FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Public read visits of public profiles" ON user_visits
    FOR SELECT TO anon, authenticated
    USING (EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.user_id = user_visits.user_id AND p.is_public = true));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO profiles (user_id, display_name, avatar_url)
  VALUES (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

CREATE TABLE IF NOT EXISTS user_tasting_notes (
  user_id          uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  coffee_id        text NOT NULL,
  rating           smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  tasted           text[] NOT NULL DEFAULT '{}',
  method           text,
  body             text,
  heard_of_roaster boolean,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, coffee_id)
);
ALTER TABLE user_tasting_notes ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "Users read own tasting notes"   ON user_tasting_notes FOR SELECT TO authenticated USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Users insert own tasting notes" ON user_tasting_notes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Users update own tasting notes" ON user_tasting_notes FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Schema for owner self-service editing (#506, epic #502).
--
-- Apply by hand (no migration framework in this repo). Additive except for one
-- privilege change: the default table-wide UPDATE grant on shops is revoked from
-- `authenticated` and replaced by a column-level grant on the owner-editable
-- columns. No app code updates shops as `authenticated` today; scripts use the
-- service role, which is unaffected.
--
-- owners — one row per ownership grant, inserted by hand during claim approval.
--          Targets exactly one of a company (covers every shop under it) or a
--          company-less shop. Owners can read their own rows; nobody else can.
-- shop_edits — change log written by trigger on every owner UPDATE of shops,
--          one row per changed field. No policies: admin (service role) only.
-- is_shop_owner(uuid) — true when auth.uid() owns the shop directly or via its
--          company. SECURITY DEFINER so RLS on owners doesn't apply inside it.

CREATE TABLE IF NOT EXISTS owners (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  shop_id    uuid REFERENCES shops(uuid) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT owners_one_target CHECK (num_nonnulls(company_id, shop_id) = 1),
  UNIQUE (user_id, company_id),
  UNIQUE (user_id, shop_id)
);

CREATE INDEX IF NOT EXISTS owners_user_id_idx ON owners(user_id);

ALTER TABLE owners ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON owners TO authenticated;

DO $$ BEGIN
  CREATE POLICY "Owners read own rows" ON owners FOR SELECT TO authenticated USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE shops ADD COLUMN IF NOT EXISTS owner_note text;
ALTER TABLE shops ADD COLUMN IF NOT EXISTS owner_note_updated_at timestamptz;

DO $$ BEGIN
  ALTER TABLE shops ADD CONSTRAINT shops_owner_note_length CHECK (char_length(owner_note) <= 300);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS shop_edits (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id    uuid NOT NULL REFERENCES shops(uuid) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  field      text NOT NULL,
  old_value  jsonb,
  new_value  jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS shop_edits_shop_id_idx ON shop_edits(shop_id, created_at DESC);

ALTER TABLE shop_edits ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION is_shop_owner(shop_uuid uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM owners o
    JOIN shops s ON s.uuid = shop_uuid
    WHERE o.user_id = auth.uid()
      AND (o.shop_id = s.uuid OR o.company_id = s.company_id)
  )
$$;

REVOKE EXECUTE ON FUNCTION is_shop_owner(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION is_shop_owner(uuid) TO authenticated;

DO $$ BEGIN
  CREATE POLICY "Owners update own shops" ON shops FOR UPDATE TO authenticated
    USING (is_shop_owner(uuid)) WITH CHECK (is_shop_owner(uuid));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

REVOKE UPDATE ON shops FROM authenticated;
GRANT UPDATE (owner_note, owner_note_updated_at, website, amenities) ON shops TO authenticated;

CREATE OR REPLACE FUNCTION log_shop_owner_edit()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  f text;
BEGIN
  IF auth.uid() IS NULL OR NOT is_shop_owner(NEW.uuid) THEN
    RETURN NEW;
  END IF;
  FOREACH f IN ARRAY ARRAY['owner_note', 'website', 'amenities'] LOOP
    IF to_jsonb(OLD) -> f IS DISTINCT FROM to_jsonb(NEW) -> f THEN
      INSERT INTO shop_edits (shop_id, user_id, field, old_value, new_value)
      VALUES (NEW.uuid, auth.uid(), f, to_jsonb(OLD) -> f, to_jsonb(NEW) -> f);
    END IF;
  END LOOP;
  RETURN NEW;
END
$$;

DROP TRIGGER IF EXISTS shops_owner_edit_log ON shops;
CREATE TRIGGER shops_owner_edit_log AFTER UPDATE ON shops
  FOR EACH ROW EXECUTE FUNCTION log_shop_owner_edit();

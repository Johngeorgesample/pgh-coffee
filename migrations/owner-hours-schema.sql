-- Owner-editable hours (#503, epic #502). Depends on owners-schema.sql.
--
-- Apply by hand. Additive: one function, and shop_hours_updated gains a
-- `source` column so the client can attribute hours (Google vs. the owner).
--
-- set_owner_hours(shop_uuid, rows) — replaces a shop's weekly schedule in one
--          transaction, marks meta source = 'shop_submitted' (the Google refresh
--          skips any non-google_places source), and logs a shop_edits row.
--          rows: [{ "day_of_week": 0-6, "opens_at": "HH:MM", "closes_at": "HH:MM" }].
--          spans_midnight is derived here, never trusted from the caller.
--          SECURITY DEFINER because owners have no direct write on shop_hours or
--          shop_hours_meta; it checks is_shop_owner itself.

CREATE OR REPLACE VIEW shop_hours_updated AS
  SELECT shop_uuid, fetched_at AS updated_at, source FROM shop_hours_meta
  WHERE status IN ('ok', 'no_hours');

CREATE OR REPLACE FUNCTION set_owner_hours(shop_uuid uuid, rows jsonb)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  old_rows jsonb;
  new_rows jsonb;
BEGIN
  IF NOT is_shop_owner(shop_uuid) THEN
    RAISE EXCEPTION 'not an owner of this shop' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF jsonb_typeof(rows) <> 'array' OR jsonb_array_length(rows) = 0 THEN
    RAISE EXCEPTION 'hours must include at least one open day' USING ERRCODE = 'check_violation';
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
           'day_of_week', (r->>'day_of_week')::smallint,
           'opens_at', (r->>'opens_at')::time,
           'closes_at', (r->>'closes_at')::time,
           'spans_midnight', (r->>'closes_at')::time < (r->>'opens_at')::time
         ) ORDER BY (r->>'day_of_week')::smallint, (r->>'opens_at')::time), '[]')
    INTO new_rows
    FROM jsonb_array_elements(rows) r;

  IF EXISTS (SELECT 1 FROM jsonb_array_elements(new_rows) r WHERE r->>'opens_at' = r->>'closes_at') THEN
    RAISE EXCEPTION 'a range must open and close at different times' USING ERRCODE = 'check_violation';
  END IF;

  SELECT coalesce(jsonb_agg(to_jsonb(h) - 'id' - 'shop_uuid' ORDER BY h.day_of_week, h.opens_at), '[]')
    INTO old_rows
    FROM shop_hours h WHERE h.shop_uuid = set_owner_hours.shop_uuid;

  DELETE FROM shop_hours h WHERE h.shop_uuid = set_owner_hours.shop_uuid;
  INSERT INTO shop_hours (shop_uuid, day_of_week, opens_at, closes_at, spans_midnight)
    SELECT set_owner_hours.shop_uuid, (r->>'day_of_week')::smallint, (r->>'opens_at')::time,
           (r->>'closes_at')::time, (r->>'spans_midnight')::boolean
    FROM jsonb_array_elements(new_rows) r;

  INSERT INTO shop_hours_meta (shop_uuid, source, status, fetched_at)
    VALUES (set_owner_hours.shop_uuid, 'shop_submitted', 'ok', now())
    ON CONFLICT ON CONSTRAINT shop_hours_meta_pkey DO UPDATE SET source = 'shop_submitted', status = 'ok', fetched_at = now();

  INSERT INTO shop_edits (shop_id, user_id, field, old_value, new_value)
    VALUES (set_owner_hours.shop_uuid, auth.uid(), 'hours', old_rows, new_rows);
END
$$;

REVOKE EXECUTE ON FUNCTION set_owner_hours(uuid, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION set_owner_hours(uuid, jsonb) TO authenticated;

-- Rollback for owner-hours-schema.sql. Leaves owner-written hours and their
-- 'shop_submitted' meta rows in place; flip source back to 'google_places' to
-- hand a shop back to the Google refresh.
DROP FUNCTION IF EXISTS set_owner_hours(uuid, jsonb);

DROP VIEW IF EXISTS shop_hours_updated;
CREATE VIEW shop_hours_updated AS
  SELECT shop_uuid, fetched_at AS updated_at FROM shop_hours_meta
  WHERE status IN ('ok', 'no_hours');
GRANT SELECT ON shop_hours_updated TO anon, authenticated;

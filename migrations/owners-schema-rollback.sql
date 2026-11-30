-- Rollback for owners-schema.sql. Drops owners, shop_edits (the whole change log),
-- and the owner_note columns (every owner note). Irreversible. Restores the
-- default table-wide UPDATE grant on shops to `authenticated`.

DROP TRIGGER IF EXISTS shops_owner_edit_log ON shops;
DROP TRIGGER IF EXISTS shops_owner_edit_guard ON shops;
DROP FUNCTION IF EXISTS guard_shop_owner_edit();
DROP FUNCTION IF EXISTS log_shop_owner_edit();
DROP POLICY IF EXISTS "Owners update own shops" ON shops;
REVOKE UPDATE (owner_note, website, amenities) ON shops FROM authenticated;
GRANT UPDATE ON shops TO authenticated;
DROP FUNCTION IF EXISTS is_shop_owner(uuid);
DROP TABLE IF EXISTS shop_edits;
ALTER TABLE shops DROP CONSTRAINT IF EXISTS shops_owner_note_length;
ALTER TABLE shops DROP COLUMN IF EXISTS owner_note_updated_at;
ALTER TABLE shops DROP COLUMN IF EXISTS owner_note;
DROP TABLE IF EXISTS owners;

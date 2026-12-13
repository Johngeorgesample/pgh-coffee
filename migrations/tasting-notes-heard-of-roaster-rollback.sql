-- Rollback for tasting-notes-heard-of-roaster.sql. Drops the column and its data.

ALTER TABLE user_tasting_notes DROP COLUMN IF EXISTS heard_of_roaster;

-- Adds the optional "Have you heard of this roaster before?" answer to the
-- advent tasting journal. Purely additive; NULL means unanswered.

ALTER TABLE user_tasting_notes ADD COLUMN IF NOT EXISTS heard_of_roaster boolean;

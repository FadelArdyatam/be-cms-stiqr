-- Add commission_amount column to ReferralLog
-- Assumes table "ReferralLog" already exists with primary fields

ALTER TABLE "ReferralLog"
ADD COLUMN IF NOT EXISTS commission_amount INTEGER NOT NULL DEFAULT 0;

-- Optional: backfill existing rows to 0 is handled by DEFAULT


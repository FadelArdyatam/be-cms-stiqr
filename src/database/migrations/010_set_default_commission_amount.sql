-- Migration: 010_set_default_commission_amount.sql
-- Description: Set default commission_amount to 10000 and backfill existing rows if needed

ALTER TABLE "ReferralLog"
  ALTER COLUMN commission_amount SET DEFAULT 10000;

-- Backfill existing rows with 0 or NULL to 10000
UPDATE "ReferralLog" 
SET commission_amount = 10000 
WHERE commission_amount IS NULL OR commission_amount = 0;


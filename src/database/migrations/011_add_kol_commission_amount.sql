-- Migration: 011_add_kol_commission_amount.sql
-- Description: Add kol_commission_amount to Merchant with default 10000

ALTER TABLE "Merchant"
  ADD COLUMN IF NOT EXISTS kol_commission_amount INTEGER NOT NULL DEFAULT 10000;


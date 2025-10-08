-- Migration: 009_create_test_referral_data.sql
-- Description: Create test referral data for KOL testing
-- Author: AI Assistant
-- Date: 2025-09-08

-- Insert test referral data for KOL testing
-- This migration creates sample referral data to test KOL dashboard functionality

INSERT INTO "ReferralLog" (
    id, 
    kol_merchant_id, 
    referred_merchant_id, 
    status, 
    amount, 
    commission_amount, 
    created_at, 
    updated_at
)
SELECT 
    gen_random_uuid() as id,
    m.id as kol_merchant_id,
    ref_m.id as referred_merchant_id,
    CASE 
        WHEN ROW_NUMBER() OVER (ORDER BY ref_m.created_at) = 1 THEN 'pending'
        WHEN ROW_NUMBER() OVER (ORDER BY ref_m.created_at) = 2 THEN 'approved'
        ELSE 'paid'
    END as status,
    CASE 
        WHEN ROW_NUMBER() OVER (ORDER BY ref_m.created_at) = 1 THEN 500000
        WHEN ROW_NUMBER() OVER (ORDER BY ref_m.created_at) = 2 THEN 750000
        ELSE 1000000
    END as amount,
    CASE 
        WHEN ROW_NUMBER() OVER (ORDER BY ref_m.created_at) = 1 THEN 25000
        WHEN ROW_NUMBER() OVER (ORDER BY ref_m.created_at) = 2 THEN 37500
        ELSE 50000
    END as commission_amount,
    NOW() as created_at,
    NOW() as updated_at
FROM "Merchant" m
CROSS JOIN (
    SELECT id, created_at 
    FROM "Merchant" 
    WHERE is_kol = false 
    ORDER BY created_at 
    LIMIT 3
) ref_m
WHERE m.is_kol = true
LIMIT 3;

-- Add comment to track this migration
COMMENT ON TABLE "ReferralLog" IS 'Contains referral tracking data for KOL commission system. Updated with test data migration 009.';
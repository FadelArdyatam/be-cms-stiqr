-- Hapus tabel lama jika ada
DROP TABLE IF EXISTS "ReferralLog" CASCADE;

-- Buat tabel ReferralLog baru
CREATE TABLE "ReferralLog" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kol_merchant_id VARCHAR NOT NULL,       -- merchant_id dari KOL
  referred_merchant_id VARCHAR NOT NULL,  -- merchant_id dari orang yang menggunakan referral
  amount NUMERIC(15,2) DEFAULT 0,        -- reward / komisi
  status VARCHAR(20) DEFAULT 'pending',  -- pending, paid, cancelled, dsb
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  -- Foreign key constraints
  CONSTRAINT fk_kol FOREIGN KEY (kol_merchant_id) REFERENCES "Merchant"(id),
  CONSTRAINT fk_referred FOREIGN KEY (referred_merchant_id) REFERENCES "Merchant"(id)
);

-- Trigger updated_at untuk ReferralLog
CREATE OR REPLACE FUNCTION update_referrallog_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_referrallog_timestamp ON "ReferralLog";

CREATE TRIGGER trg_update_referrallog_timestamp
BEFORE UPDATE ON "ReferralLog"
FOR EACH ROW
EXECUTE FUNCTION update_referrallog_updated_at();

ALTER TABLE admin_console
ADD COLUMN IF NOT EXISTS merchant_id VARCHAR;

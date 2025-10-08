-- Pastikan kolom is_kol dan referral_code ada
ALTER TABLE "Merchant"
ADD COLUMN IF NOT EXISTS is_kol BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS referral_code VARCHAR(50);

-- Buat trigger updated_at
CREATE OR REPLACE FUNCTION update_merchant_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_merchant_timestamp ON "Merchant";

CREATE TRIGGER trg_update_merchant_timestamp
BEFORE UPDATE ON "Merchant"
FOR EACH ROW
EXECUTE FUNCTION update_merchant_updated_at();

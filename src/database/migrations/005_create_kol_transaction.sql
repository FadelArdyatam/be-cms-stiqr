CREATE TABLE IF NOT EXISTS "KolTransaction" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id VARCHAR NOT NULL,
  amount NUMERIC(15,2) NOT NULL,
  status VARCHAR(50) DEFAULT 'pending',
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  CONSTRAINT fk_merchant FOREIGN KEY (merchant_id) REFERENCES "Merchant"(id)
);

CREATE OR REPLACE FUNCTION update_koltransaction_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_koltransaction_timestamp ON "KolTransaction";

CREATE TRIGGER trg_update_koltransaction_timestamp
BEFORE UPDATE ON "KolTransaction"
FOR EACH ROW
EXECUTE FUNCTION update_koltransaction_updated_at();

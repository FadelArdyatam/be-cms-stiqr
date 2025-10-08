-- Create kol_activation table to track active intervals of KOL

CREATE TABLE IF NOT EXISTS kol_activation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kol_merchant_id VARCHAR(50) NOT NULL,
  activated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  deactivated_at TIMESTAMP NULL,
  changed_by_admin_id UUID NULL,
  note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Indexes to speed up lookups
CREATE INDEX IF NOT EXISTS idx_kol_activation_kol ON kol_activation(kol_merchant_id);
CREATE INDEX IF NOT EXISTS idx_kol_activation_active ON kol_activation(kol_merchant_id, deactivated_at);


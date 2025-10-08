CREATE TABLE IF NOT EXISTS kols (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(15) NOT NULL,
  category VARCHAR(50) NOT NULL CHECK (category IN ('Influencer', 'Content Creator', 'Business Partner', 'Other')),
  description TEXT,
  social_media JSONB,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('active', 'inactive', 'pending')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_kols_email ON kols(email);
CREATE INDEX IF NOT EXISTS idx_kols_status ON kols(status);
CREATE INDEX IF NOT EXISTS idx_kols_category ON kols(category);
CREATE INDEX IF NOT EXISTS idx_kols_created_at ON kols(created_at);

-- Add comment to table
COMMENT ON TABLE kols IS 'Table for storing Key Opinion Leader (KOL) information';
COMMENT ON COLUMN kols.id IS 'Unique identifier for KOL';
COMMENT ON COLUMN kols.name IS 'Full name of the KOL';
COMMENT ON COLUMN kols.email IS 'Email address of the KOL (unique)';
COMMENT ON COLUMN kols.phone IS 'Phone number of the KOL';
COMMENT ON COLUMN kols.category IS 'Category/type of KOL';
COMMENT ON COLUMN kols.description IS 'Description or bio of the KOL';
COMMENT ON COLUMN kols.social_media IS 'JSON object containing social media handles';
COMMENT ON COLUMN kols.status IS 'Current status of the KOL account';
COMMENT ON COLUMN kols.created_at IS 'Timestamp when KOL was created';
COMMENT ON COLUMN kols.updated_at IS 'Timestamp when KOL was last updated'; 
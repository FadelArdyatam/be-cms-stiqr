CREATE TABLE IF NOT EXISTS admin_Console (
  id_admin VARCHAR PRIMARY KEY,
  name VARCHAR NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('Superadmin', 'Admin', 'Operasional', 'Kol')),
  status VARCHAR(20) NOT NULL DEFAULT 'belum aktif' CHECK (status IN ('aktif', 'belum aktif')),
  last_login_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
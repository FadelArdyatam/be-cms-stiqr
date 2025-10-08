-- Update admin_console role constraint to include 'Kol' role
ALTER TABLE admin_console DROP CONSTRAINT IF EXISTS admin_console_role_check;
ALTER TABLE admin_console ADD CONSTRAINT admin_console_role_check 
  CHECK (role IN ('Superadmin', 'Admin', 'Operasional', 'Kol'));

-- Add comment
COMMENT ON COLUMN admin_console.role IS 'User role: Superadmin, Admin, Operasional, or Kol'; 
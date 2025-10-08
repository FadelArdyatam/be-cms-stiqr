export interface ConsoleUser {
  id_admin: string;
  name: string;
  email: string;
  password: string;
  role: 'Superadmin' | 'Admin' | 'Kol';
  status: 'aktif' | 'belum aktif';
  last_login_at?: Date;
  created_at: Date;
  updated_at: Date;
  merchant_id?: string | null
}
export interface Merchant {
  id?: string
  name?: string
  phone_number?: string
  email?: string
  address?: string
  post_code?: string
  category?: string
  province?: string
  regency?: string
  district?: string
  village?: string
  type: string
  pin?: string
  created_at: Date
  updated_at: Date
  user_id?: number
  block_number?: string
  mcc_code?: string
  mcc_name?: string
  rt_number?: string
  rw_number?: string
  // status: boolean
  // referral_code?: string
  // is_kol?:boolean
}
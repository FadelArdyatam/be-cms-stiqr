export interface Settlement {
  id: number
  settlement_id: string
  amount: number
  created_at: Date
  updated_at: Date
  account_id?: string
  merchant_id?: string
  notes?: string
  retry: number
  status?: string
  type?: string
  admin_fee: number
}
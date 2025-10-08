export interface Balance {
  id: number
  amount: number
  cash_amount?: number
  non_cash_amount?: number
  created_at: Date
  updated_at: Date
  merchant_id: string
}
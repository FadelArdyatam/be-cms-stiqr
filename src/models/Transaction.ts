export interface Transaction {
  transaction_id: string
  transaction_date: Date
  total_amount: number
  payment_method: string
  transaction_status: string
  created_at: Date
  updated_at: Date
  merchant_id: string
  sales_id?: string
  qr_transaction_id?: string
  channel?: number
  pay_amount?: number
  qris_provider?: string
  net_amount?: number
}
export interface PaymentAyoconnect {
  transactionId: number
  refNumber: string
  account_number: string
  customer_name?: string
  category: string
  amount: number
  total_admin: number
  processing_fee: number
  denom?: string
  validity?: string
  product_name: string
  product_code: string
  customer_detail?: any
  bill_details?: any
  product_details?: any
  extra_fields?: any
  user_id: number
  created_at: Date
  updated_at: Date
  margin_fee_stiqr: number
  is_personal: boolean
}
export interface Purchase {
  id: number
  purchase_id: string
  amount: number
  refnumber: string
  status?: string
  type: string
  date: Date
  created_at: Date
  updated_at: Date
  merchant_id: string
  payment_metode?: string
  orderId?: string
  net_amount?: number
}
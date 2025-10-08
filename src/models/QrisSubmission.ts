export interface QrisSubmission {
  qris_submission_id: string
  status: string
  annual_revenue: string
  deed_doc?: string
  deed_update_doc?: string
  legal_doc?: string
  legal_update_doc?: string
  nib?: string
  ktp: string
  npwp?: string
  bussiness_photo: string
  daily_income: string
  daily_transaction: string
  merchant_id: string
}
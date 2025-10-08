export interface DashboardMetrics {
  totalMerchantRegistered: number
  totalMerchantNewThisMonth: number
  merchantActive7Days: number
  merchantInactive7Days: number
  totalTransactionPPOBThisMonth: {
    count: number
    amount: number
  }
  totalTransactionQRISThisMonth: {
    count: number
    amount: number
  }
  totalWithdrawalThisMonth: {
    count: number
    amount: number
  }
  totalNonCashBalance: number
  totalMerchantWithQris: number
  totalMerchantWithoutQris: number
  
}
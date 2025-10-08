export type MerchantLogType = 'QRIS' | 'PPOB' | 'SETTLEMENT'

export interface MerchantTransactionLogItem{
    source: MerchantLogType
    source_id: string
    created_at: string
    amount: number
    status: string
    payment_method?: string
    description?: string
}

export interface MerchantTransactionLogQuery{
    merchant_id: string
    page?: number
    limit?: number
    start_date? : string
    end_date? : string
    type?: MerchantLogType | 'ALL'
    status?: string
    search?: string
    sort?: 'asc' | 'desc'
}

export interface MerchantTransactionLogResult{
    rows: MerchantTransactionLogItem[]
    total: number
    page: number
    limit: number
}


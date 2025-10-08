export interface KolTransaction {
    id: string;
    merchant_id: string;
    amount: number;
    status?: 'pending' | 'paid' | 'cancelled';
    description: string;
    created_at : Date;
    updated_at : Date;
}
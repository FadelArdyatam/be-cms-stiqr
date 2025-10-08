export interface ReferralLog {
    id: string;
    kol_merchant_id: string;
    referred_merchant_id: string;
    amount : number;
    commission_amount?: number;
    status?: 'pending' | 'verified' | 'approved' | 'rejected' | 'paid' | 'cancelled';
    created_at : Date;
    updated_at : Date;
}
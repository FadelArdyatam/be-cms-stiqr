import BaseRepository from './BaseRepository'
import { DashboardMetrics } from '../models/DashboardMetrics'
import { MerchantSummary } from '../models/MerchantSummary'


type Period = 'today' | 'last_7_days' | 'this_month';

export default class DashboardRepository extends BaseRepository {
  async getTotalMerchantRegistered(): Promise<number> {
    const result = await this.query(
      `SELECT COUNT(*) as count 
       FROM "Merchant" m
       INNER JOIN "User" u ON m.user_id = u.id
       WHERE u.is_active = true`
    )
    return parseInt(result.rows[0].count)
  }

  async getTotalMerchantNewThisMonth(): Promise<number> {
    const result = await this.query(
      `SELECT COUNT(*) as count 
       FROM "Merchant" m
       INNER JOIN "User" u ON m.user_id = u.id
       WHERE u.is_active = true
       AND EXTRACT(MONTH FROM m.created_at) = EXTRACT(MONTH FROM CURRENT_DATE)
       AND EXTRACT(YEAR FROM m.created_at) = EXTRACT(YEAR FROM CURRENT_DATE)`
    )
    return parseInt(result.rows[0].count)
  }

  async getNewMerchantsThisMonthDetails(): Promise<Array<{ merchant_id: string, merchant_name: string, phone_number: string, created_at: string }>> {
    const result = await this.query(
      `SELECT 
         m.id as merchant_id,
         m.name as merchant_name,
         u.phone_number,
         m.created_at
       FROM "Merchant" m
       INNER JOIN "User" u ON m.user_id = u.id
       WHERE u.is_active = true
       AND EXTRACT(MONTH FROM m.created_at) = EXTRACT(MONTH FROM CURRENT_DATE)
       AND EXTRACT(YEAR FROM m.created_at) = EXTRACT(YEAR FROM CURRENT_DATE)
       ORDER BY m.created_at DESC`
    )
    return result.rows
  }

  async getMerchantWithQris(): Promise<number>{
    const result = await this.query(
      `SELECT COUNT(*) as count
       FROM "Merchant" m
       LEFT JOIN "Qris_Submission" qs ON m.id = qs.merchant_id
       WHERE qs.status = 'approved'`
    )
    return parseInt(result.rows[0].count)
  }

  async getMerchantWithoutQris(): Promise<number>{
    const result = await this.query(
      `SELECT COUNT(*) as count
       FROM "Merchant" m
       LEFT JOIN "Qris_Submission" qs ON m.id = qs.merchant_id
       WHERE qs.status != 'approved'`
    )
    return parseInt(result.rows[0].count)
  }
  async getTotalTransactionPPOBThisMonth(): Promise<{ count: number, amount: number }> {
    const result = await this.query(
      `SELECT 
         COUNT(*) as count,
         COALESCE(SUM(p.amount), 0) as amount
       FROM "Purchase" p
       LEFT JOIN "Payment_Ayoconnect" pa ON p.id = pa."transactionId"
       WHERE EXTRACT(MONTH FROM p.created_at) = EXTRACT(MONTH FROM CURRENT_DATE)
       AND EXTRACT(YEAR FROM p.created_at) = EXTRACT(YEAR FROM CURRENT_DATE)
       AND p.status = 'Berhasil'`
    )
    if (result.rows.length === 0) {
      return {
        count: 0,
        amount: 0
      }
    }

    return {
      count: parseInt(result.rows[0].count),
      amount: parseInt(result.rows[0].amount)
    }
  }


  async getTotalTransactionQRISThisMonth(): Promise<{ count: number, amount: number }> {
    const result = await this.query(
      `SELECT 
        COUNT(*) as count,
        COALESCE(SUM(t.total_amount), 0) as amount
        FROM "Transaction" t
        WHERE EXTRACT(MONTH FROM t.created_at) = EXTRACT(MONTH FROM CURRENT_DATE)
        AND EXTRACT(YEAR FROM t.created_at) = EXTRACT(YEAR FROM CURRENT_DATE)
        AND t.transaction_status = 'success'
        AND t.payment_method ILIKE '%QRIS%'`
    )
    return {
      count: parseInt(result.rows[0].count),
      amount: parseInt(result.rows[0].amount)
    }
  }


  async getTotalWithdrawalThisMonth(): Promise<{ count: number, amount: number }> {
    const result = await this.query(
      `SELECT 
         COUNT(*) as count,
         COALESCE(SUM(amount), 0) as amount
       FROM "Settlement"
       WHERE EXTRACT(MONTH FROM created_at) = EXTRACT(MONTH FROM CURRENT_DATE)
       AND EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM CURRENT_DATE)
       AND status = 'Berhasil'
       AND type = 'Non Tunai'`
    )
    return {
      count: parseInt(result.rows[0].count),
      amount: parseInt(result.rows[0].amount)
    }
  }

  async getTotalNonCashBalance(): Promise<number> {
    const result = await this.query(
      `SELECT 
         COALESCE(SUM(non_cash_amount), 0) as total_non_cash
       FROM "Balance"
       WHERE non_cash_amount > 0`
    )
    console.log(result.rows[0].total_non_cash)
    return parseInt(result.rows[0].total_non_cash)
  }

  async getDashboardMetrics(): Promise<DashboardMetrics> {
    const [
      totalMerchantRegistered,
      totalMerchantNewThisMonth,
      merchantActive7Days,
      merchantInactive7Days,
      totalTransactionPPOBThisMonth,
      totalTransactionQRISThisMonth,
      totalWithdrawalThisMonth,
      totalNonCashBalance,
      totalMerchantWithQris,
      totalMerchantWithoutQris
    ] = await Promise.all([
      this.getTotalMerchantRegistered(),
      this.getTotalMerchantNewThisMonth(),
      this.getMerchantActive7Days(),
      this.getMerchantInactive7Days(),
      this.getTotalTransactionPPOBThisMonth(),
      this.getTotalTransactionQRISThisMonth(),
      this.getTotalWithdrawalThisMonth(),
      this.getTotalNonCashBalance(),
      this.getMerchantWithQris(),
      this.getMerchantWithoutQris()
    ])

    return {
      totalMerchantRegistered,
      totalMerchantNewThisMonth,
      merchantActive7Days,
      merchantInactive7Days,
      totalTransactionPPOBThisMonth,
      totalTransactionQRISThisMonth,
      totalWithdrawalThisMonth,
      totalNonCashBalance,
      totalMerchantWithQris,
      totalMerchantWithoutQris
    }
  }

  async getMerchantActive7Days(): Promise<number> {
    const result = await this.query(
      `SELECT COUNT(DISTINCT merchant_id) as count 
     FROM (
       SELECT merchant_id FROM "Transaction" 
       WHERE created_at >= CURRENT_DATE - INTERVAL '7 days' 
       AND transaction_status = 'success'
       UNION
       SELECT merchant_id FROM "Purchase" 
       WHERE created_at >= CURRENT_DATE - INTERVAL '7 days' 
       AND status = 'success'
     ) as active_merchants`
    )
    return parseInt(result.rows[0].count)
  }

  async getActiveMerchants7DaysDetails(): Promise<Array<{ merchant_id: string, merchant_name: string, phone_number: string }>> {
    const result = await this.query(
      `SELECT DISTINCT m.id as merchant_id, m.name as merchant_name, u.phone_number
       FROM "Merchant" m
       INNER JOIN "User" u ON m.user_id = u.id
       WHERE u.is_active = true AND m.id IN (
         SELECT DISTINCT merchant_id FROM (
           SELECT merchant_id FROM "Transaction" 
           WHERE created_at >= CURRENT_DATE - INTERVAL '7 days' 
           AND transaction_status = 'success'
           UNION
           SELECT merchant_id FROM "Purchase" 
           WHERE created_at >= CURRENT_DATE - INTERVAL '7 days' 
           AND status = 'success'
         ) as active_merchants
       )
       ORDER BY m.name`
    )
    return result.rows
  }

  async getMerchantInactive7Days(): Promise<number> {
    const result = await this.query(
      `SELECT COUNT(*) as count
       FROM "Merchant" m
       INNER JOIN "User" u ON m.user_id = u.id
       WHERE u.is_active = true
       AND m.id NOT IN (
         SELECT DISTINCT merchant_id FROM (
           SELECT merchant_id FROM "Transaction"
           WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
           AND transaction_status = 'success'
           UNION
           SELECT merchant_id FROM "Purchase"
           WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
           AND status = 'success'
         ) as active_merchants
       )`
    )
    return parseInt(result.rows[0].count)
  }

  private getPeriodCondition(period?: Period): { transaction: string, purchase: string, settlement: string } {
    if (!period) {
      return {
        transaction: '',
        purchase: '',
        settlement: ''
      }
    }
    
    switch (period) {
      case 'today':
        return {
          transaction: 'AND DATE(t.created_at) = CURRENT_DATE',
          purchase: 'AND DATE(p.created_at) = CURRENT_DATE',
          settlement: 'AND DATE(s.created_at) = CURRENT_DATE'
        }
      case 'last_7_days':
        return {
          transaction: 'AND t.created_at >= CURRENT_DATE - INTERVAL \'7 days\'',
          purchase: 'AND p.created_at >= CURRENT_DATE - INTERVAL \'7 days\'',
          settlement: 'AND s.created_at >= CURRENT_DATE - INTERVAL \'7 days\''
        }
      case 'this_month':
        return {
          transaction: 'AND EXTRACT(MONTH FROM t.created_at) = EXTRACT(MONTH FROM CURRENT_DATE) AND EXTRACT(YEAR FROM t.created_at) = EXTRACT(YEAR FROM CURRENT_DATE)',
          purchase: 'AND EXTRACT(MONTH FROM p.created_at) = EXTRACT(MONTH FROM CURRENT_DATE) AND EXTRACT(YEAR FROM p.created_at) = EXTRACT(YEAR FROM CURRENT_DATE)',
          settlement: 'AND EXTRACT(MONTH FROM s.created_at) = EXTRACT(MONTH FROM CURRENT_DATE) AND EXTRACT(YEAR FROM s.created_at) = EXTRACT(YEAR FROM CURRENT_DATE)'
        }
      default:
        return {
          transaction: '',
          purchase: '',
          settlement: ''
        }
    }
  }

  async getMerchantSummary(period?: Period, search?: string): Promise<MerchantSummary[]> {
  const periodCondition = this.getPeriodCondition(period)

  let searchCondition = ''
  const params: any[] = []

  if (search) {
    searchCondition = `AND (m.name ILIKE $${params.length + 1} OR u.phone_number ILIKE $${params.length + 1})`
    params.push(`%${search}%`)
  }

  const query = `
    SELECT 
        m.id as merchant_id, 
        m.name as merchant_name, 
        u.phone_number, 
        COALESCE(b.cash_amount, 0) as cash_amount,
        COALESCE(b.non_cash_amount, 0) as non_cash_amount,
        COALESCE(t_stats.count, 0) as total_sales_count,
        COALESCE(t_stats.amount, 0) as total_sales_amount,
        COALESCE(p_stats.count, 0) as total_ppob_count,
        COALESCE(p_stats.amount, 0) as total_ppob_amount,
        COALESCE(s_stats.count, 0) as total_withdrawal_count,
        COALESCE(s_stats.amount, 0) as total_withdrawal_amount
    FROM "Merchant" m
    LEFT JOIN "User" u ON m.user_id = u.id
    LEFT JOIN "Balance" b ON m.id = b.merchant_id
    LEFT JOIN (
      SELECT merchant_id, COUNT(*) as count, SUM(total_amount) as amount
      FROM "Transaction" t
      WHERE transaction_status = 'success'
      ${periodCondition.transaction}
      GROUP BY merchant_id
    ) t_stats ON m.id = t_stats.merchant_id
    LEFT JOIN (
      SELECT merchant_id, COUNT(*) as count, SUM(amount) as amount
      FROM "Purchase" p
      WHERE status = 'success'
      ${periodCondition.purchase}
      GROUP BY merchant_id
    ) p_stats ON m.id = p_stats.merchant_id
    LEFT JOIN (
      SELECT merchant_id, COUNT(*) as count, SUM(amount) as amount
      FROM "Settlement" s
      WHERE status = 'success'
      ${periodCondition.settlement}
      GROUP BY merchant_id
    ) s_stats ON m.id = s_stats.merchant_id
    WHERE u.is_active = true
    ${searchCondition}
    ORDER BY m.name
  `

  return (await this.query(query, params)).rows
}
}
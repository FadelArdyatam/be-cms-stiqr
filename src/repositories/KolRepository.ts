import BaseRepository from "./BaseRepository";
import { Kol, CreateKolRequest, UpdateKolRequest } from "../models/Kol";
import { Merchant } from "src/models/Merchant";

export default class KolRepository extends BaseRepository {

  async kolList(search?: string, page: number = 1, limit: number = 20) {
    try {
      const offset = (page - 1) * limit;
      const params: any[] = [];

      let where = "WHERE u.is_active = true";
      if (search) {
        params.push(`%${search}%`);
        where += ` AND (m.name ILIKE $${params.length} OR u.email ILIKE $${params.length})`;
      }

      // Count query
      const countParams = search ? [`%${search}%`] : [];
      const countWhere = search ? 
        "WHERE u.is_active = true AND (m.name ILIKE $1 OR u.email ILIKE $1) AND m.is_kol = true" :
        "WHERE u.is_active = true AND m.is_kol = true";
      
      const countResult = await this.query(
        `SELECT COUNT(*) as total
         FROM "Merchant" m
         INNER JOIN "User" u ON m.user_id = u.id
         ${countWhere}`,
        countParams
      );
      
      const total = parseInt(countResult.rows[0]?.total || '0');

      // Data query
      params.push(limit);
      params.push(offset);

      const rows = await this.query(
        `SELECT
          m.id,
          m.name,
          u.email,
          m.category,
          m.referral_code,
          m.is_kol,
          m.created_at
         FROM "Merchant" m
         INNER JOIN "User" u ON m.user_id = u.id
         ${where} AND m.is_kol = true
         ORDER BY m.created_at DESC
         LIMIT $${params.length - 1} OFFSET $${params.length}`,
        params
      );

      return {
        rows: rows.rows,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      };
    } catch (error) {
      console.error('Error in kolList:', error);
      throw error;
    }
  }

  async findKolMerchantByUserId(userId: string) {
    const res = await this.query(
      `SELECT m.id as kol_merchant_id, m.name, m.referral_code, m.category
       FROM "Merchant" m
       WHERE m.user_id = $1 AND m.is_kol = true
       LIMIT 1`,
      [userId]
    )
    return res.rows[0] || null
  }

  async getKolSummary(kolMerchantId: string, from?: string, to?: string) {
    // filters
    const filters: string[] = ['r.kol_merchant_id = $1']
    const params: any[] = [kolMerchantId]
    if (from) { params.push(from); filters.push(`r.created_at >= $${params.length}`) }
    if (to) { params.push(to); filters.push(`r.created_at <= $${params.length}`) }
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : ''

    const totalReferral = await this.query(
      `SELECT COUNT(*) AS total FROM "ReferralLog" r ${where}`,
      params
    )

    const totalCommission = await this.query(
      `SELECT COALESCE(SUM(r.commission_amount),0) AS total
       FROM "ReferralLog" r
       ${where} AND r.status IN ('approved','paid')`,
      params
    )

    const byStatus = await this.query(
      `SELECT r.status, COUNT(*)::int AS count
       FROM "ReferralLog" r
       ${where}
       GROUP BY r.status`,
      params
    )

    // active interval (current open interval)
    const activeInterval = await this.query(
      `SELECT activated_at, deactivated_at
       FROM kol_activation
       WHERE kol_merchant_id = $1
       ORDER BY activated_at DESC
       LIMIT 1`,
      [kolMerchantId]
    )

    return {
      total_referral: parseInt(totalReferral.rows[0]?.total || '0'),
      total_commission: parseInt(totalCommission.rows[0]?.total || '0'),
      by_status: byStatus.rows,
      active_interval: activeInterval.rows[0] || null
    }
  }

  async getKolReferrals(kolMerchantId: string, page = 1, limit = 20, status?: string, from?: string, to?: string) {
    const offset = (page - 1) * limit
    const conditions: string[] = ['r.kol_merchant_id = $1']
    const params: any[] = [kolMerchantId]
    if (status) { params.push(status); conditions.push(`r.status = $${params.length}`) }
    if (from) { params.push(from); conditions.push(`r.created_at >= $${params.length}`) }
    if (to) { params.push(to); conditions.push(`r.created_at <= $${params.length}`) }
    const where = `WHERE ${conditions.join(' AND ')}`

    const totalRes = await this.query(
      `SELECT COUNT(*) AS total FROM "ReferralLog" r ${where}`,
      params
    )
    const total = parseInt(totalRes.rows[0]?.total || '0')

    params.push(limit); params.push(offset)
    const rows = await this.query(
      `SELECT r.id, r.referred_merchant_id, COALESCE(m.name, r.referred_merchant_id) AS referred_name, r.status, r.amount, r.commission_amount, r.created_at
       FROM "ReferralLog" r
       LEFT JOIN "Merchant" m ON m.id = r.referred_merchant_id
       ${where}
       ORDER BY r.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    )

    return { rows: rows.rows, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async getKolUserProfile(userId: string) {
    const userRes = await this.query(
      `SELECT u.email, u.is_active, u.created_at
       FROM "User" u
       WHERE u.id = $1`,
      [userId]
    )
    
    return userRes.rows[0] || null
  }
}
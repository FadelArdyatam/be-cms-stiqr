import { FastifyRequest, FastifyReply } from 'fastify'
import KolRepository from '../../repositories/KolRepository'
import pool from '../../config/database'

const kolRepository = new KolRepository()

export async function getKolAnalytics(request: FastifyRequest, reply: FastifyReply) {
  try {
    const { period = '30' } = (request.query as any) || {}
    const days = parseInt(period)
    
    // Get overall KOL statistics
    const totalKols = await pool.query(
      `SELECT COUNT(*) as count FROM "Merchant" WHERE is_kol = true`
    )
    
    const activeKols = await pool.query(
      `SELECT COUNT(DISTINCT m.id) as count 
       FROM "Merchant" m 
       INNER JOIN "User" u ON m.user_id = u.id 
       WHERE m.is_kol = true AND u.is_active = true`
    )
    
    const totalReferrals = await pool.query(
      `SELECT COUNT(*) as count FROM "ReferralLog" 
       WHERE created_at >= NOW() - INTERVAL '${days} days'`
    )
    
    const totalCommissions = await pool.query(
      `SELECT COALESCE(SUM(commission_amount), 0) as total 
       FROM "ReferralLog" 
       WHERE status IN ('approved', 'paid') 
       AND created_at >= NOW() - INTERVAL '${days} days'`
    )
    
    const pendingApprovals = await pool.query(
      `SELECT COUNT(*) as count FROM "ReferralLog" WHERE status = 'pending'`
    )
    
    // Get top performers
    const topPerformers = await pool.query(
      `SELECT 
         m.name as kol_name,
         m.referral_code,
         COUNT(r.id) as referral_count,
         COALESCE(SUM(r.commission_amount), 0) as total_commission
       FROM "Merchant" m
       LEFT JOIN "ReferralLog" r ON m.id = r.kol_merchant_id
       WHERE m.is_kol = true
       AND (r.created_at >= NOW() - INTERVAL '${days} days' OR r.id IS NULL)
       GROUP BY m.id, m.name, m.referral_code
       ORDER BY referral_count DESC, total_commission DESC
       LIMIT 10`
    )
    
    // Get referral status breakdown
    const statusBreakdown = await pool.query(
      `SELECT 
         status,
         COUNT(*) as count,
         COALESCE(SUM(commission_amount), 0) as total_commission
       FROM "ReferralLog"
       WHERE created_at >= NOW() - INTERVAL '${days} days'
       GROUP BY status`
    )
    
    // Get daily referral trends
    const dailyTrends = await pool.query(
      `SELECT 
         DATE(created_at) as date,
         COUNT(*) as referral_count,
         COALESCE(SUM(commission_amount), 0) as daily_commission
       FROM "ReferralLog"
       WHERE created_at >= NOW() - INTERVAL '${days} days'
       GROUP BY DATE(created_at)
       ORDER BY date DESC`
    )
    
    reply.send({
      message: 'KOL Analytics retrieved successfully',
      data: {
        overview: {
          total_kols: parseInt(totalKols.rows[0].count),
          active_kols: parseInt(activeKols.rows[0].count),
          total_referrals: parseInt(totalReferrals.rows[0].count),
          total_commissions: parseInt(totalCommissions.rows[0].total),
          pending_approvals: parseInt(pendingApprovals.rows[0].count)
        },
        top_performers: topPerformers.rows,
        status_breakdown: statusBreakdown.rows,
        daily_trends: dailyTrends.rows,
        period_days: days
      }
    })
  } catch (error) {
    console.error('Error in getKolAnalytics:', error)
    reply.status(500).send({ message: 'Internal server error', data: {} })
  }
}

export async function getKolPerformanceReport(request: FastifyRequest, reply: FastifyReply) {
  try {
    const { from, to, kol_id } = (request.query as any) || {}
    
    let whereClause = 'WHERE m.is_kol = true'
    const params: any[] = []
    
    if (from) {
      params.push(from)
      whereClause += ` AND r.created_at >= $${params.length}`
    }
    
    if (to) {
      params.push(to)
      whereClause += ` AND r.created_at <= $${params.length}`
    }
    
    if (kol_id) {
      params.push(kol_id)
      whereClause += ` AND m.id = $${params.length}`
    }
    
    const performanceData = await pool.query(
      `SELECT 
         m.id as kol_id,
         m.name as kol_name,
         m.referral_code,
         u.email as kol_email,
         COUNT(r.id) as total_referrals,
         COUNT(CASE WHEN r.status = 'pending' THEN 1 END) as pending_referrals,
         COUNT(CASE WHEN r.status = 'approved' THEN 1 END) as approved_referrals,
         COUNT(CASE WHEN r.status = 'paid' THEN 1 END) as paid_referrals,
         COUNT(CASE WHEN r.status = 'rejected' THEN 1 END) as rejected_referrals,
         COALESCE(SUM(r.amount), 0) as total_amount,
         COALESCE(SUM(r.commission_amount), 0) as total_commission,
         COALESCE(AVG(r.amount), 0) as avg_amount_per_referral,
         CASE 
           WHEN COUNT(r.id) > 0 THEN 
             ROUND((COUNT(CASE WHEN r.status IN ('approved', 'paid') THEN 1 END) * 100.0 / COUNT(r.id)), 2)
           ELSE 0 
         END as conversion_rate
       FROM "Merchant" m
       INNER JOIN "User" u ON m.user_id = u.id
       LEFT JOIN "ReferralLog" r ON m.id = r.kol_merchant_id
       ${whereClause}
       GROUP BY m.id, m.name, m.referral_code, u.email
       ORDER BY total_referrals DESC, total_commission DESC`,
      params
    )
    
    reply.send({
      message: 'KOL Performance Report retrieved successfully',
      data: {
        performance_data: performanceData.rows,
        filters: { from, to, kol_id },
        generated_at: new Date().toISOString()
      }
    })
  } catch (error) {
    console.error('Error in getKolPerformanceReport:', error)
    reply.status(500).send({ message: 'Internal server error', data: {} })
  }
}

export async function getKolDetailedView(request: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = request.params as any
    const { page = 1, limit = 20 } = (request.query as any) || {}
    
    // Get KOL basic info
    const kolInfo = await pool.query(
      `SELECT 
         m.id, m.name, m.referral_code, m.category, m.kol_commission_amount,
         u.email, u.is_active, u.created_at
       FROM "Merchant" m
       INNER JOIN "User" u ON m.user_id = u.id
       WHERE m.id = $1 AND m.is_kol = true`,
      [id]
    )
    
    if (kolInfo.rows.length === 0) {
      return reply.status(404).send({ message: 'KOL not found', data: {} })
    }
    
    // Get KOL referrals
    const offset = (page - 1) * limit
    const referrals = await pool.query(
      `SELECT 
         r.id, r.referred_merchant_id, r.status, r.amount, r.commission_amount, r.created_at,
         ref_m.name as referred_merchant_name
       FROM "ReferralLog" r
       LEFT JOIN "Merchant" ref_m ON r.referred_merchant_id = ref_m.id
       WHERE r.kol_merchant_id = $1
       ORDER BY r.created_at DESC
       LIMIT $2 OFFSET $3`,
      [id, limit, offset]
    )
    
    // Get referral count
    const referralCount = await pool.query(
      `SELECT COUNT(*) as count FROM "ReferralLog" WHERE kol_merchant_id = $1`,
      [id]
    )
    
    // Get commission summary
    const commissionSummary = await pool.query(
      `SELECT 
         status,
         COUNT(*) as count,
         COALESCE(SUM(commission_amount), 0) as total_commission
       FROM "ReferralLog"
       WHERE kol_merchant_id = $1
       GROUP BY status`,
      [id]
    )
    
    reply.send({
      message: 'KOL detailed view retrieved successfully',
      data: {
        kol_info: kolInfo.rows[0],
        referrals: referrals.rows,
        total_referrals: parseInt(referralCount.rows[0].count),
        commission_summary: commissionSummary.rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: parseInt(referralCount.rows[0].count),
          total_pages: Math.ceil(parseInt(referralCount.rows[0].count) / parseInt(limit))
        }
      }
    })
  } catch (error) {
    console.error('Error in getKolDetailedView:', error)
    reply.status(500).send({ message: 'Internal server error', data: {} })
  }
}

export async function getKolCommission(request: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = request.params as any
    const res = await pool.query(
      `SELECT kol_commission_amount FROM "Merchant" WHERE id = $1 AND is_kol = true LIMIT 1`,
      [id]
    )
    if (res.rows.length === 0) {
      return reply.status(404).send({ message: 'KOL not found', data: {} })
    }
    reply.send({ message: 'OK', data: { kol_commission_amount: parseInt(res.rows[0].kol_commission_amount || 0) } })
  } catch (error) {
    console.error('Error in getKolCommission:', error)
    reply.status(500).send({ message: 'Internal server error', data: {} })
  }
}

export async function updateKolCommission(request: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = request.params as any
    const { kol_commission_amount } = (request.body as any) || {}
    const amount = parseInt(kol_commission_amount)
    if (!Number.isFinite(amount) || amount < 0) {
      return reply.status(400).send({ message: 'kol_commission_amount must be a non-negative number', data: {} })
    }
    const res = await pool.query(
      `UPDATE "Merchant" SET kol_commission_amount = $1, updated_at = NOW() WHERE id = $2 AND is_kol = true RETURNING kol_commission_amount`,
      [amount, id]
    )
    if (res.rowCount === 0) {
      return reply.status(404).send({ message: 'KOL not found', data: {} })
    }
    reply.send({ message: 'Updated', data: { kol_commission_amount: parseInt(res.rows[0].kol_commission_amount || 0) } })
  } catch (error) {
    console.error('Error in updateKolCommission:', error)
    reply.status(500).send({ message: 'Internal server error', data: {} })
  }
}

export async function bulkUpdateReferralStatus(request: FastifyRequest, reply: FastifyReply) {
  try {
    const { referral_ids, status, reason } = request.body as any
    
    if (!referral_ids || !Array.isArray(referral_ids) || referral_ids.length === 0) {
      return reply.status(400).send({ message: 'Referral IDs are required', data: {} })
    }
    
    if (!status || !['pending', 'approved', 'paid', 'rejected'].includes(status)) {
      return reply.status(400).send({ message: 'Valid status is required', data: {} })
    }
    
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      
      const updatePromises = referral_ids.map((id: string) => 
        client.query(
          `UPDATE "ReferralLog" 
           SET status = $1, updated_at = NOW()
           WHERE id = $2`,
          [status, id]
        )
      )
      
      await Promise.all(updatePromises)
      
      await client.query('COMMIT')
      
      reply.send({
        message: 'Bulk update completed successfully',
        data: {
          updated_count: referral_ids.length,
          status,
          reason,
          updated_at: new Date().toISOString()
        }
      })
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  } catch (error) {
    console.error('Error in bulkUpdateReferralStatus:', error)
    reply.status(500).send({ message: 'Internal server error', data: {} })
  }
}

export async function exportKolData(request: FastifyRequest, reply: FastifyReply) {
  try {
    const { format = 'json', from, to } = (request.query as any) || {}
    
    let whereClause = 'WHERE m.is_kol = true'
    const params: any[] = []
    
    if (from) {
      params.push(from)
      whereClause += ` AND r.created_at >= $${params.length}`
    }
    
    if (to) {
      params.push(to)
      whereClause += ` AND r.created_at <= $${params.length}`
    }
    
    const exportData = await pool.query(
      `SELECT 
         m.id as kol_id,
         m.name as kol_name,
         m.referral_code,
         u.email as kol_email,
         r.id as referral_id,
         r.referred_merchant_id,
         ref_m.name as referred_merchant_name,
         r.status,
         r.amount,
         r.commission_amount,
         r.created_at as referral_date,
         r.updated_at as last_updated
       FROM "Merchant" m
       INNER JOIN "User" u ON m.user_id = u.id
       LEFT JOIN "ReferralLog" r ON m.id = r.kol_merchant_id
       LEFT JOIN "Merchant" ref_m ON r.referred_merchant_id = ref_m.id
       ${whereClause}
       ORDER BY m.name, r.created_at DESC`,
      params
    )
    
    if (format === 'csv') {
      // Convert to CSV format
      const csvHeader = 'KOL ID,KOL Name,Referral Code,KOL Email,Referral ID,Referred Merchant ID,Referred Merchant Name,Status,Amount,Commission,Referral Date,Last Updated\n'
      const csvRows = exportData.rows.map(row => 
        `"${row.kol_id}","${row.kol_name}","${row.referral_code}","${row.kol_email}","${row.referral_id}","${row.referred_merchant_id}","${row.referred_merchant_name}","${row.status}","${row.amount}","${row.commission_amount}","${row.referral_date}","${row.last_updated}"`
      ).join('\n')
      
      reply.header('Content-Type', 'text/csv')
      reply.header('Content-Disposition', 'attachment; filename="kol_data_export.csv"')
      reply.send(csvHeader + csvRows)
    } else {
      reply.send({
        message: 'KOL data exported successfully',
        data: {
          export_data: exportData.rows,
          total_records: exportData.rows.length,
          export_format: format,
          filters: { from, to },
          exported_at: new Date().toISOString()
        }
      })
    }
  } catch (error) {
    console.error('Error in exportKolData:', error)
    reply.status(500).send({ message: 'Internal server error', data: {} })
  }
}
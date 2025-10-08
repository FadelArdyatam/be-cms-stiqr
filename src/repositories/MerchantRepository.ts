import {
	MerchantTransactionLogQuery,
	MerchantTransactionLogResult,
} from "src/models/MerchantLog";
import BaseRepository from "./BaseRepository";

export type Period = "today" | "last_7_days" | "this_month";

export default class MerchantRepository extends BaseRepository {
	async listMerchants(search?: string, page: number = 1, limit: number = 20) {
		const offset = (page - 1) * limit;
		const params: any[] = [];
		let where = "WHERE u.is_active = true";
		if (search) {
			params.push(`%${search}%`);
			where += ` AND (m.name ILIKE $${params.length} OR u.email ILIKE $${params.length})`;
		}
		params.push(limit);
		params.push(offset);

		const rows = await this.query(
			`SELECT m.id, m.name, u.email, m.category, m.created_at, m.updated_at, m.is_kol, m.referral_code
			 FROM "Merchant" m
			 INNER JOIN "User" u ON m.user_id = u.id
			 ${where}
			 ORDER BY m.created_at DESC
			 LIMIT $${params.length - 1} OFFSET $${params.length}`,
			params
		);
		const countRes = await this.query(
			`SELECT COUNT(*) as count
			 FROM "Merchant" m INNER JOIN "User" u ON m.user_id = u.id ${where
				.replace("LIMIT", "")
				.replace("OFFSET", "")}`,
			search ? [`%${search}%`] : []
		);

		return { rows: rows.rows, total: parseInt(countRes.rows[0].count) };
	}

	async updateIsKolByMerchantId(merchant_id: string, isKol: boolean) {
		return await this.query(
			`UPDATE "Merchant" SET is_kol = $1, updated_at = NOW() WHERE id = $2`,
			[isKol, merchant_id]
		);
	}

	// removed updateReferralCommission from MerchantRepository

	async getMerchantById(id: string) {
		const res = await this.query(
			`SELECT m.id, m.name, u.email, m.category, m.created_at, m.updated_at, m.is_kol, m.referral_code,
				qs.status as qris_status, qs.updated_at as qris_updated_at
			 FROM "Merchant" m
			 INNER JOIN "User" u ON m.user_id = u.id
			 LEFT JOIN LATERAL (
				SELECT status, updated_at
				FROM "Qris_Submission" s
				WHERE s.merchant_id = m.id
				ORDER BY updated_at DESC NULLS LAST
				LIMIT 1
			 ) qs ON true
			 WHERE m.id = $1`,
			[id]
		);
		return res.rows[0] || null;
	}

	private periodClause(columnAlias: string, period?: Period) {
		if (!period) return "";
		switch (period) {
			case "today":
				return `AND DATE(${columnAlias}.created_at) = CURRENT_DATE`;
			case "last_7_days":
				return `AND ${columnAlias}.created_at >= NOW() - INTERVAL '7 days'`;
			case "this_month":
				return `AND EXTRACT(MONTH FROM ${columnAlias}.created_at) = EXTRACT(MONTH FROM CURRENT_DATE) AND EXTRACT(YEAR FROM ${columnAlias}.created_at) = EXTRACT(YEAR FROM CURRENT_DATE)`;
			default:
				return "";
		}
	}

	async getMerchantActivity(id: string) {
		// Build counts and amounts for today, last_7_days, this_month
		const periods: Period[] = ["today", "last_7_days", "this_month"];
		const result: any = {};
		for (const p of periods) {
			const txQris = await this.query(
				`SELECT COUNT(*) as count, COALESCE(SUM(t.total_amount),0) as amount
				 FROM "Transaction" t
				 WHERE t.merchant_id = $1 AND t.transaction_status = 'success' AND t.payment_method ILIKE '%QRIS%' ${this.periodClause(
					"t",
					p
				)}`,
				[id]
			);
			const txPpob = await this.query(
				`SELECT COUNT(*) as count, COALESCE(SUM(p.amount),0) as amount
				 FROM "Purchase" p
				 WHERE p.merchant_id = $1 AND p.status = 'Berhasil' ${this.periodClause(
					"p",
					p
				)}`,
				[id]
			);
			const withdrawals = await this.query(
				`SELECT COUNT(*) as count, COALESCE(SUM(s.amount),0) as amount
				 FROM "Settlement" s
				 WHERE s.merchant_id = $1 AND s.status = 'Berhasil' AND s.type = 'Non Tunai' ${this.periodClause(
					"s",
					p
				)}`,
				[id]
			);
			result[p] = {
				qris_transactions: parseInt(txQris.rows[0].count),
				qris_amount: parseInt(txQris.rows[0].amount),
				ppob_transactions: parseInt(txPpob.rows[0].count),
				ppob_amount: parseInt(txPpob.rows[0].amount),
				total_transactions:
					parseInt(txQris.rows[0].count) + parseInt(txPpob.rows[0].count),
				total_amount:
					parseInt(txQris.rows[0].amount) + parseInt(txPpob.rows[0].amount),
				withdrawals: parseInt(withdrawals.rows[0].count),
				withdrawals_amount: parseInt(withdrawals.rows[0].amount),
			};
		}
		return result;
	}
	
	async getMerchantTransactionLogs(
		query: MerchantTransactionLogQuery
	  ): Promise<MerchantTransactionLogResult> {
		const {
		  merchant_id,
		  page = 1,
		  limit = 20,
		  start_date,
		  end_date,
		  type = 'ALL',
		  status,
		  search,
		  sort = 'desc',
		} = query
	  
		// Param stabil untuk UNION
		// $1 = merchant_id, $2 = start_date, $3 = end_date, $4 = status pattern
		const baseParams: any[] = [
		  merchant_id,
		  start_date ?? null,
		  end_date ?? null,
		  status ? `%${status}%` : null,
		]
	  
		const typeFilter = (alias: string) => {
		  if (type === 'ALL' || !type) return ''
		  if (type === 'QRIS') return ` AND ${alias}.payment_method ILIKE '%QRIS%'`
		  if (type === 'PPOB') return '' // sudah tabel Purchase
		  if (type === 'SETTLEMENT') return '' // sudah tabel Settlement
		  return ''
		}
	  
		const unionSql = `
		(
		  SELECT
			'QRIS'::text AS source,
			t.transaction_id AS source_id,
			t.created_at,
			t.total_amount AS amount,
			t.transaction_status AS status,
			t.payment_method,
			NULL::text AS description,
			t.merchant_id
		  FROM "Transaction" t
		  WHERE t.merchant_id = $1
			AND ($2::date IS NULL OR t.created_at::date >= $2)
			AND ($3::date IS NULL OR t.created_at::date <= $3)
			AND ($4::text IS NULL OR t.transaction_status ILIKE $4)
			${type === 'QRIS' ? typeFilter('t') : ''}
		)
		UNION ALL
		(
		  SELECT
			'PPOB'::text AS source,
			p.purchase_id AS source_id,
			p.created_at,
			p.amount AS amount,
			COALESCE(p.status,'') AS status,
			NULL::text AS payment_method,
			p.refnumber AS description,
			p.merchant_id
		  FROM "Purchase" p
		  WHERE p.merchant_id = $1
			AND ($2::date IS NULL OR p.created_at::date >= $2)
			AND ($3::date IS NULL OR p.created_at::date <= $3)
			AND ($4::text IS NULL OR COALESCE(p.status,'') ILIKE $4)
			${type && type !== 'ALL' && type !== 'PPOB' ? 'AND 1=0' : ''}
		)
		UNION ALL
		(
		  SELECT
			'SETTLEMENT'::text AS source,
			s.settlement_id AS source_id,
			s.created_at,
			s.amount AS amount,
			COALESCE(s.status,'') AS status,
			NULL::text AS payment_method,
			COALESCE(s.notes,'') AS description,
			COALESCE(s.merchant_id,'') AS merchant_id
		  FROM "Settlement" s
		  WHERE s.merchant_id = $1
			AND ($2::date IS NULL OR s.created_at::date >= $2)
			AND ($3::date IS NULL OR s.created_at::date <= $3)
			AND ($4::text IS NULL OR COALESCE(s.status,'') ILIKE $4)
			${type && type !== 'ALL' && type !== 'SETTLEMENT' ? 'AND 1=0' : ''}
		)
		`
	  
		const offset = (page - 1) * limit
		const outerWhere: string[] = []
		const outerParams: any[] = []
		let outerIdx = baseParams.length + 1
	  
		if (search) {
		  outerWhere.push(`(source_id ILIKE $${outerIdx} OR COALESCE(description,'') ILIKE $${outerIdx})`)
		  outerParams.push(`%${search}%`)
		  outerIdx++
		}
	  
		const orderBy = (sort || '').toLowerCase() === 'asc' ? 'ASC' : 'DESC'
		const outerWhereSql = outerWhere.length ? `WHERE ${outerWhere.join(' AND ')}` : ''
	  
		const pagedSql = `
		  WITH unioned AS (
			${unionSql}
		  )
		  SELECT source, source_id, to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SSZ') AS created_at,
				 amount::bigint AS amount, status, payment_method, description
		  FROM unioned
		  ${outerWhereSql}
		  ORDER BY created_at ${orderBy}
		  LIMIT ${limit} OFFSET ${offset}
		`
	  
		const countSql = `
		  WITH unioned AS (
			${unionSql}
		  )
		  SELECT COUNT(*)::bigint AS count
		  FROM unioned
		  ${outerWhereSql}
		`
	  
		const dataRes = await this.query(pagedSql, [...baseParams, ...outerParams])
		const countRes = await this.query(countSql, [...baseParams, ...outerParams])
		const total = parseInt(countRes.rows[0]?.count || '0', 10)
	  
		return { rows: dataRes.rows, total, page, limit }
	  }
	  
	async getMerchantTransactionSummary(merchantId: string, start_date?: string, end_date?: string) {
		const params: any[] = [merchantId]
		let idx = 2

		const dateFilter = (alias: string) => {
			let s = ''
			if (start_date) {
				s += ` AND ${alias}.created_at::date >= $${idx++}`
				params.push(start_date)
			}
			if (end_date) {
				s += ` AND ${alias}.created_at::date <= $${idx++}`
				params.push(end_date)
			}
			return s
		}

		const sql = `
		  SELECT
			(SELECT COALESCE(COUNT(*),0) FROM "Transaction" t
			 WHERE t.merchant_id = $1 ${dateFilter('t')} AND t.payment_method ILIKE '%QRIS%') AS qris_count,
			(SELECT COALESCE(SUM(t.total_amount),0) FROM "Transaction" t
			 WHERE t.merchant_id = $1 ${dateFilter('t')} AND t.payment_method ILIKE '%QRIS%') AS qris_amount,
	  
			(SELECT COALESCE(COUNT(*),0) FROM "Purchase" p
			 WHERE p.merchant_id = $1 ${dateFilter('p')}) AS ppob_count,
			(SELECT COALESCE(SUM(p.amount),0) FROM "Purchase" p
			 WHERE p.merchant_id = $1 ${dateFilter('p')}) AS ppob_amount,
	  
			(SELECT COALESCE(COUNT(*),0) FROM "Settlement" s
			 WHERE s.merchant_id = $1 ${dateFilter('s')}) AS settlement_count,
			(SELECT COALESCE(SUM(s.amount),0) FROM "Settlement" s
			 WHERE s.merchant_id = $1 ${dateFilter('s')}) AS settlement_amount
		`

		const res = await this.query(sql, params)
		const row = res.rows[0] || {
			qris_count: 0, qris_amount: 0,
			ppob_count: 0, ppob_amount: 0,
			settlement_count: 0, settlement_amount: 0,
		}

		return {
			qris: { count: Number(row.qris_count), amount: Number(row.qris_amount) },
			ppob: { count: Number(row.ppob_count), amount: Number(row.ppob_amount) },
			settlement: { count: Number(row.settlement_count), amount: Number(row.settlement_amount) },
			total: {
				count: Number(row.qris_count) + Number(row.ppob_count) + Number(row.settlement_count),
				amount: Number(row.qris_amount) + Number(row.ppob_amount) + Number(row.settlement_amount),
			},
		}
	}
}

import { FastifyReply, FastifyRequest } from 'fastify'
import MerchantRepository from '../../repositories/MerchantRepository'
import { start } from 'repl'

const repo = new MerchantRepository()

export async function getMerchantList(request: FastifyRequest, reply: FastifyReply) {
	const { page, limit, search } = (request.query as any) || {}
	const pageNum = parseInt(page) || 1
	const limitNum = Math.min(parseInt(limit) || 20, 100)
	const result = await repo.listMerchants(search, pageNum, limitNum)

	reply.send({ message: 'Merchants retrieved', data: result })
}

export async function getMerchantDetail(request: FastifyRequest, reply: FastifyReply) {
	const { id } = request.params as any
	request.log.info({ route: 'merchant-detail', params: request.params, user: (request as any).user }, 'Merchant detail request')
	const data = await repo.getMerchantById(id)
	request.log.info({ route: 'merchant-detail', found: Boolean(data) }, 'Merchant detail response')
	if (!data) return reply.code(404).send({ message: 'Merchant not found' })
	reply.send({ message: 'Merchant detail', data })
}

export async function getMerchantActivity(request: FastifyRequest, reply: FastifyReply) {
	const { id } = request.params as any
	request.log.info({ route: 'merchant-activity', params: request.params }, 'Merchant activity request')
	const data = await repo.getMerchantActivity(id)
	request.log.info({ route: 'merchant-activity', keys: Object.keys(data || {}) }, 'Merchant activity response')
	reply.send({ message: 'Merchant activity', data })
}

// export async function updateMerchantIsKol(request: FastifyRequest, reply: FastifyReply) {
// 	const { id } = request.params as any
// 	const { is_kol } = (request.body as any) || {}
// 	if (typeof is_kol !== 'boolean') {
// 		return reply.code(400).send({ message: 'is_kol must be boolean' })
// 	}
// 	await repo.updateIsKolByMerchantId(id, is_kol)
// 	reply.send({ message: 'Merchant is_kol updated', data: { id, is_kol } })
// }


export async function getMerchantTransactionLogs(request: FastifyRequest, reply: FastifyReply) {
	const { id } = request.params as any
	const { page, limit, start_date, end_date, type, status, search, sort } = (request.query as any) || {}
	const pageNum = Math.max(parseInt(page) || 1, 1)
	const limitNum = Math.min(Math.max(parseInt(limit) || 20, 1), 100)
	request.log.info({ route: 'merchant-logs', params: request.params, query: { page: pageNum, limit: limitNum, start_date, end_date, type, status, search, sort } }, 'Merchant logs request')

	const data = await repo.getMerchantTransactionLogs({
		merchant_id: id,
		page: pageNum,
		limit: limitNum,
		start_date,
		end_date,
		type,
		status,
		search,
		sort,

	})
	request.log.info({ route: 'merchant-logs', total: data?.total, rows: data?.rows?.length }, 'Merchant logs response')

	reply.send({
		message: 'Merchant transaction logs',
		data
	})
}

// removed updateReferralCommission as per latest requirement
export async function getMerchantTransactionSummary(request: FastifyRequest, reply: FastifyReply){
	const { id } = request.params as any
	const { start_date, end_date } = (request.query as any) || {}
	console.log({ route: 'merchant-logs-summary', params: request.params, query: { start_date, end_date } }, 'Merchant logs summary request')
	
	const data = await repo.getMerchantTransactionSummary(id, start_date, end_date)
	console.log({ route: 'merchant-logs-summary', data }, 'Merchant logs summary response')
	reply.send({
		message: 'Merchant transaction summary',
		data
	})
}


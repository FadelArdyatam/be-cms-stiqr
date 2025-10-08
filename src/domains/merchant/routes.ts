import { FastifyInstance, FastifyPluginAsync } from 'fastify'
import { authenticate } from '../../middlewares/Auth'
import { 
	getMerchantList, 
	getMerchantDetail,
	getMerchantActivity, 
	// updateMerchantIsKol, 
	getMerchantTransactionLogs,
	getMerchantTransactionSummary
} from './handler'

const merchant: FastifyPluginAsync = async (fastify: FastifyInstance) => {
	fastify.get('/', { preHandler: [authenticate], handler: getMerchantList })

	// Debug route: must be registered BEFORE parameterized routes
	fastify.get('/_debug', async (request, reply) => {
		reply.send({ ok: true, module: 'merchant' })
	})

	fastify.get('/:id', { preHandler: [authenticate], handler: getMerchantDetail })
	fastify.get('/:id/activity', { preHandler: [authenticate], handler: getMerchantActivity })
	//fastify.put('/:id/is-kol', { preHandler: [authenticate], handler: updateMerchantIsKol })

	fastify.get('/:id/transaction-logs', {
		preHandler: [authenticate], 
		handler: getMerchantTransactionLogs
	})

	fastify.get('/:id/transaction-logs/summary', {
		preHandler: [authenticate],
		handler: getMerchantTransactionSummary
	})
}

export default merchant